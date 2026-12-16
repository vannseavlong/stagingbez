import { SECTION_BODY } from "@/app/components/common/sectionText";
import type { PolicyNode } from "@/lib/booking-policy";

type Props = { table: NonNullable<PolicyNode["table"]> };

export default function PolicyDetailTable({ table }: Props) {
  const [labelHead, textHead] = table.columns;
  return (
    <>
      <table className="mt-4 hidden md:table w-full border-collapse text-left font-sans">
        <thead>
          <tr className="border-b border-gray-300 text-[16px] font-bold text-[#1a1a1a]">
            <th scope="col" className="py-3 pr-4 w-[28%]">{labelHead}</th>
            <th scope="col" className="py-3">{textHead}</th>
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => (
            <tr key={row.label} className="border-b border-gray-200 align-top">
              <th scope="row" className="py-4 pr-4 text-[16px] font-semibold text-[#1a1a1a]">{row.label}</th>
              <td className={`${SECTION_BODY} py-4`}>{row.text}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="mt-4 md:hidden flex flex-col gap-4 font-sans">
        {table.rows.map((row) => (
          <li key={row.label} className="rounded-xl border border-gray-200 p-4">
            <p className="text-[16px] font-bold text-[#1a1a1a]">{row.label}</p>
            <p className={`${SECTION_BODY} mt-2`}>{row.text}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
