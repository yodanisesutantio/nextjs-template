import Navbar from "@/core/components/Navbar/Navbar";
import Sketchbook from "@/core/components/Sketchbook/Sketchbook";
import { SITE } from "@/data/site";

export default function Home() {
  return (
    <div className={`journal flex flex-1 flex-col`}>
      <Navbar />
      <main className={`my-auto pb-12`}>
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
