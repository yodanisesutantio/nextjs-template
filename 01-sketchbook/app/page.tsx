"use-client";

import Navbar from "@/core/components/Navbar/Navbar";
import Sketchbook from "@/core/components/Sketchbook/Sketchbook";

export default function Home() {
  return (
    <div
      className={`flex flex-col flex-1 w-full items-center justify-center bg-zinc-50 font-sans dark:bg-black`}
    >
      <Navbar />
      <div className={`flex flex-1 w-full flex-col px-12 lg:px-32 xl:px-40`}>
        <main
          className={`flex flex-1 w-full flex-col items-center justify-between bg-white dark:bg-black sm:items-start`}
        >
          <Sketchbook />
        </main>
      </div>
    </div>
  );
}
