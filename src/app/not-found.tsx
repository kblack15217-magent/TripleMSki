import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-16 text-center">
      <p className="text-6xl">🗺️</p>
      <h1 className="mt-4 text-3xl font-black">Oops, that trail doesn&apos;t exist!</h1>
      <Link href="/" className="mt-6 inline-block rounded-2xl bg-sky-500 px-6 py-3 font-bold text-white">
        Back to the mountains
      </Link>
    </div>
  );
}
