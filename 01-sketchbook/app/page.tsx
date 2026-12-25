import Navbar from "@/core/components/Navbar/Navbar";
import Sketchbook from "@/core/components/Sketchbook/Sketchbook";
import { SITE } from "@/data/site";

export default function Home() {
  return (
    <div
      className={`flex flex-1 flex-col bg-zinc-50 font-sans text-zinc-900 dark:bg-black dark:text-zinc-100`}
    >
      <Navbar />
      <main
        className={`mx-2 flex-1 bg-white sm:mx-12 lg:mx-32 xl:mx-40 dark:bg-black`}
      >
        <Sketchbook />
      </main>
      {(SITE.instagram || SITE.email) && (
        <footer
          className={`flex justify-center gap-6 py-6 text-sm underline underline-offset-4`}
        >
          {SITE.instagram && <a href={SITE.instagram}>Instagram</a>}
          {SITE.email && <a href={`mailto:${SITE.email}`}>Email</a>}
        </footer>
      )}
    </div>
  );
}
