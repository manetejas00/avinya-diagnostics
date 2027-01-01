import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="container-site py-20 text-center">
      <p className="eyebrow">Page not found</p>
      <h1 className="display-title mt-3 text-[clamp(2rem,4vw,2.8rem)]">We couldn&apos;t find that page</h1>
      <p className="mx-auto mt-3 max-w-md text-[0.96rem] leading-relaxed text-muted">
        The page may have moved. Search diagnostic tests or contact the team for help.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/" className="inline-flex h-12 items-center rounded-[10px] bg-teal-700 px-5 text-[0.92rem] font-bold text-white hover:bg-teal-600">
          Back to home
        </Link>
        <Link href="/tests" className="inline-flex h-12 items-center rounded-[10px] border border-line bg-white px-5 text-[0.92rem] font-bold text-navy-900 hover:border-teal-600">
          Search tests
        </Link>
      </div>
    </section>
  );
}
