import { ResortCard } from "@/components/ResortCard";
import { resorts } from "@/data/resorts";

export default function Home() {
  return (
    <>
      <section className="mb-6">
        <h1 className="text-3xl font-black sm:text-4xl">Pick your mountain! 🏔️</h1>
        <p className="mt-1 text-lg text-slate-600">
          See what&apos;s open, how the snow is, and what&apos;s coming.
        </p>
      </section>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {resorts.map((resort) => (
          <ResortCard key={resort.slug} resort={resort} />
        ))}
      </div>
    </>
  );
}
