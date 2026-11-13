// Section heading in the service page style (same look as the FAQ and How It Works headers).
type Props = { subtitle: string; title: string; description?: string | null; align?: "center" | "left" };

export default function SectionHeader({ subtitle, title, description, align = "center" }: Props) {
  const center = align === "center";
  return (
    <div className={`${center ? "text-center" : ""} mb-10 md:mb-12`}>
      <p className="text-[16px] font-bold uppercase leading-8 tracking-wide font-sans bg-clip-text text-transparent bg-linear-to-r from-[#1B4CFA] to-[#102C90] inline-block">
        {subtitle}
      </p>
      <h2 className="mt-2 text-[24px] md:text-[32px] font-bold text-[#1A1A1A] leading-tight font-sans">{title}</h2>
      {description && (
        <p
          className={`mt-4 text-[16px] md:text-[18px] font-medium text-[#3D3D3D] leading-relaxed font-sans ${center ? "mx-auto max-w-2xl" : ""}`}
        >
          {description}
        </p>
      )}
    </div>
  );
}
