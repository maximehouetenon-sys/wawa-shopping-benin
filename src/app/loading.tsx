export default function Loading() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FAF9F7]">
      <div className="relative flex flex-col items-center gap-4">
        <div className="w-20 h-20 rounded-full bg-white border-2 border-[#E73E01]/25 shadow-md overflow-hidden flex items-center justify-center animate-[pulse_1.4s_ease-in-out_infinite]">
          <img
            src="/images/wawa-logo.svg"
            alt="Wawa Shopping Benin"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="text-center">
          <p className="font-display text-lg font-bold text-[#462446] tracking-tight">
            WAWA SHOPPING BENIN
          </p>
          <div className="mt-2 h-1 w-28 mx-auto rounded-full bg-[#E8E4DF] overflow-hidden">
            <div className="h-full w-1/2 rounded-full bg-[#E73E01] animate-[pulse_1s_ease-in-out_infinite]" />
          </div>
        </div>
      </div>
    </div>
  );
}
