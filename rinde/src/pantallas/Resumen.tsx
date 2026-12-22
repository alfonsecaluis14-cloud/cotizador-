import { useQuincena } from "../contexto";
import { totales } from "../logica/calculo";
import { fechaLarga } from "../logica/fechas";
import { ir } from "../ruta";
import { categoria } from "../ui/categorias";
import { Boton, Titulo } from "../ui/piezas";

export function Resumen() {
  const { q, estado, $ } = useQuincena();
  const t = totales(q);
  const previa = estado.quincenas.at(-2);
  const antes = previa && totales(previa);
  const sinMarcar = q.pagos.filter((p) => !p.pagado);
  const mayor = t.porCategoria[0]?.monto ?? 0;
  const diferencia = antes ? t.gastos - antes.gastos : 0;

  const filas: [string, number][] = [
    [q.desdeMitad ? "Empezaste con" : "Cobraste", q.ingreso],
    ["Dinero extra", t.entradas - q.ingreso],
    ["Gastos fijos", -t.fijos],
    ["Deudas", -t.deudas],
    ["Apartaste", -t.ahorro],
    ["Gastos del día a día", -t.gastos],
  ];
  const visibles = filas.filter(([, monto], i) => i === 0 || monto !== 0);

  return (
    <main className="mx-auto grid max-w-md gap-8 px-5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-8">
      <header>
        <p className="text-suave">Del {fechaLarga(q.inicio)} al {fechaLarga(q.proximoCobro)}</p>
        <Titulo>Cerraste la quincena</Titulo>
        <p className="mt-3 text-xl leading-snug" data-prueba="resultado">
          {t.resultado > 0 ? <>Te sobraron <strong>{$(t.resultado)}</strong>.</> : t.resultado < 0 ? <>Esta vez faltaron <strong>{$(-t.resultado)}</strong>. La que empieza es una cuenta nueva.</> : "Llegaste con la cuenta exacta."}
        </p>
      </header>

      <section>
        <h2 className="text-xl font-bold">En qué se fue el dinero</h2>
        <dl className="mt-1 divide-y divide-linea">
          {visibles.map(([nombre, monto]) => (
            <div key={nombre} className="flex min-h-12 items-center justify-between gap-3"><dt>{nombre}</dt><dd className="cifra font-semibold">{$(monto)}</dd></div>
          ))}
        </dl>
        {sinMarcar.length > 0 && <p className="mt-3 border-l-4 border-ambar pl-4">Quedó sin marcar como pagado: {sinMarcar.map((p) => p.nombre).join(", ")}.</p>}
      </section>

      <section>
        <h2 className="text-xl font-bold">Tus gastos del día a día</h2>
        {t.porCategoria.length === 0 && <p className="mt-2 text-suave">No anotaste gastos en esta quincena.</p>}
        <ul className="mt-3 grid gap-4">
          {t.porCategoria.map(({ categoria: id, monto }) => {
            const { Icono, nombre } = categoria(id);
            const previo = antes?.porCategoria.find((x) => x.categoria === id)?.monto ?? 0;
            return (
              <li key={id}>
                <p className="flex items-center gap-2"><Icono aria-hidden size={21} /><span className="flex-1">{nombre}</span><span className="cifra font-semibold">{$(monto)}</span></p>
                <div aria-hidden className="mt-1.5 h-3 rounded-full bg-masa"><div className="h-full rounded-full bg-verde" style={{ width: `${(monto / mayor) * 100}%` }} /></div>
                {antes && <p className="mt-1 text-[0.9rem] text-suave">La quincena anterior: {$(previo)}</p>}
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2 className="text-xl font-bold">Comparada con la anterior</h2>
        <p className="mt-2 text-lg leading-snug" data-prueba="comparacion">
          {!antes ? "Esta es tu primera quincena en Rinde. En la próxima podrás comparar." : diferencia === 0 ? "Gastaste lo mismo en tu día a día." : <>En tu día a día gastaste <strong>{$(Math.abs(diferencia))} {diferencia < 0 ? "menos" : "más"}</strong>: {$(t.gastos)} ahora y {$(antes.gastos)} antes.</>}
        </p>
        {antes && (previa.desdeMitad || q.desdeMitad) && <p className="mt-2 text-suave">Una de las dos quincenas no se anotó completa, así que la comparación es aproximada.</p>}
      </section>

      <div className="grid gap-2">
        <Boton className="min-h-[4.25rem] text-xl" onClick={() => ir("/nueva")}>Empezar la nueva quincena</Boton>
        <Boton tono="texto" onClick={() => ir("/anotar")}>Me faltó anotar un gasto</Boton>
      </div>
    </main>
  );
}
