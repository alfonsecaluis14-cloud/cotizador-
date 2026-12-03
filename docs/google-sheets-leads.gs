/**
 * Obrix · Interesados del quiz → Google Sheets
 *
 * 1. En tu hoja: Extensiones → Apps Script. Borra lo que haya y pega TODO este archivo.
 * 2. Cambia CLAVE_SECRETA por una palabra larga que inventes (la misma va en Vercel como GOOGLE_SHEET_SECRETO).
 * 3. Guarda (ícono del disquete) → Implementar → Nueva implementación → tipo "Aplicación web".
 *    Ejecutar como: Yo.  Quién tiene acceso: Cualquier usuario.  → Implementar → Autorizar.
 * 4. Copia la "URL de la aplicación web" (termina en /exec) y ponla en Vercel como GOOGLE_SHEET_WEBHOOK_URL.
 *
 * Si cambias este código después: Implementar → Administrar implementaciones → editar (lápiz) → Versión: Nueva versión.
 */
const CLAVE_SECRETA = "CAMBIA-ESTO-POR-UNA-CLAVE-LARGA";
const NOMBRE_PESTANA = "Leads";
const COLUMNAS = ["Fecha", "Nombre", "WhatsApp", "Oficio", "Cómo cotiza", "Escribirle", "Repetido", "Estado", "Notas"];

function doPost(e) {
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (!CLAVE_SECRETA || CLAVE_SECRETA.indexOf("CAMBIA-ESTO") === 0 || d.secreto !== CLAVE_SECRETA) {
      return responder({ ok: false, error: "clave" });
    }
    const candado = LockService.getScriptLock();
    candado.waitLock(10000);
    try {
      const hoja = pestana_();
      const link = String(d.escribirle || "");
      hoja.appendRow([
        texto_(d.fecha),
        texto_(d.nombre),
        texto_(d.whatsapp),
        texto_(d.oficio),
        texto_(d.como_cotiza),
        "",
        texto_(d.repetido),
        "Nuevo",
        "",
      ]);
      // Link "Escribirle" sin fórmulas (funciona con la hoja en español o en inglés).
      if (/^https:\/\/wa\.me\/\d+\?text=\S*$/.test(link)) {
        const celda = hoja.getRange(hoja.getLastRow(), 6);
        celda.setRichTextValue(SpreadsheetApp.newRichTextValue().setText("Escribirle").setLinkUrl(link).build());
      }
    } finally {
      candado.releaseLock();
    }
    return responder({ ok: true });
  } catch (err) {
    return responder({ ok: false, error: String(err) });
  }
}

/** Abre el link en el navegador para comprobar que está publicado. */
function doGet() {
  return responder({ ok: true, mensaje: "La hoja de Obrix está lista para recibir interesados." });
}

function pestana_() {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  let hoja = libro.getSheetByName(NOMBRE_PESTANA);
  if (!hoja) hoja = libro.insertSheet(NOMBRE_PESTANA);
  if (hoja.getLastRow() === 0) {
    hoja.appendRow(COLUMNAS);
    hoja.getRange(1, 1, 1, COLUMNAS.length).setFontWeight("bold").setBackground("#ea580c").setFontColor("#ffffff");
    hoja.setFrozenRows(1);
  }
  return hoja;
}

/** Evita que un texto escrito por el visitante se convierta en fórmula. */
function texto_(v) {
  const s = String(v == null ? "" : v).slice(0, 200);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function responder(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
