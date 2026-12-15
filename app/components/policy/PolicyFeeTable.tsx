import type { CellKind, PolicyCell, PolicyRow } from "@/lib/booking-policy";

type Props = {
  columns: { when: string; reschedule: string; cancel: string };
  rows: PolicyRow[];
};

const PILL: Record<CellKind, string> = {
  free: "bg-emerald-50 text-emerald-800",
  conditional: "bg-blue-50 text-[#102C90]",
  fee: "bg-amber-50 text-amber-900",
  unavailable: "bg-gray-100 text-gray-600",
};

function Pill({ cell }: { cell: PolicyCell }) {
  return (
    <span className={`inline-block rounded-md px-3 py-1.5 text-[14px] md:text-[16px] font-semibold leading-snug ${PILL[cell.kind]}`}>
      {cell.text}
    </span>
  );
}

export default function PolicyFeeTable({ columns, rows }: Props) {
  return (
    <>
      <table className="hidden md:table w-full border-collapse text-left font-sans">
        <thead>
          <tr className="border-b border-gray-300 text-[16px] font-bold text-[#1a1a1a]">
            <th scope="col" className="py-3 pr-4 w-[40%]">{columns.when}</th>
            <th scope="col" className="py-3 pr-4">{columns.reschedule}</th>
            <th scope="col" className="py-3">{columns.cancel}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.when} className="border-b border-gray-200 align-top">
              <th scope="row" className="py-4 pr-4 text-[16px] font-medium text-[#1a1a1a]">{row.when}</th>
              <td className="py-4 pr-4"><Pill cell={row.reschedule} /></td>
              <td className="py-4"><Pill cell={row.cancel} /></td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="md:hidden flex flex-col gap-4 font-sans">
        {rows.map((row) => (
          <li key={row.when} className="rounded-xl border border-gray-200 p-4">
            <p className="text-[16px] font-bold text-[#1a1a1a]">{row.when}</p>
            <dl className="mt-3 flex flex-col gap-3">
              <div>
                <dt className="mb-1 text-[14px] font-medium text-gray-600">{columns.reschedule}</dt>
                <dd><Pill cell={row.reschedule} /></dd>
              </div>
              <div>
                <dt className="mb-1 text-[14px] font-medium text-gray-600">{columns.cancel}</dt>
                <dd><Pill cell={row.cancel} /></dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}
