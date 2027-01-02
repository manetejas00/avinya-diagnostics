import Image from 'next/image';

export function HelpingHands() {
  return (
    <section className="border-y border-line bg-paper-50" aria-labelledby="helping-hands-title">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-12">
        <p className="text-[0.76rem] font-extrabold uppercase tracking-[0.08em] text-teal-700">Helping Hands</p>
        <h2 id="helping-hands-title" className="mt-2 text-[clamp(1.35rem,1.1rem+1vw,1.9rem)] font-extrabold tracking-[-0.02em] text-navy-900">
          Support that strengthens community care
        </h2>
        <p className="mt-3 max-w-[62ch] text-[0.96rem] leading-relaxed text-muted">
          We appreciate organisations that support community health and welfare initiatives.
        </p>
        <div className="mt-6 flex w-full max-w-[24rem] flex-col gap-4 rounded-[14px] border border-line bg-white p-5 shadow-soft sm:w-fit sm:max-w-none sm:flex-row sm:items-center sm:gap-6">
          <Image
            src="/images/partners/yk-trust-logo.png"
            alt="Y K Trust logo"
            width={1205}
            height={139}
            sizes="(max-width: 640px) 260px, 280px"
            className="h-auto w-full max-w-[17.5rem] object-contain"
          />
          <div>
            <p className="text-[1rem] font-extrabold text-navy-900">Y K Trust</p>
            <p className="mt-1 text-[0.86rem] text-muted">Helping Hands</p>
          </div>
        </div>
      </div>
    </section>
  );
}
