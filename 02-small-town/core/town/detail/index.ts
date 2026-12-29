import { hero } from "./hero";
import { bounce } from "./bounce";
import { garden } from "./garden";
import { mount as town } from "../TownScene";
import { environment, settings } from "./sky";
import { beveled, library } from "./materials";
import { life, softSpot, combine } from "./life";
import { finish } from "./post";
import { panel } from "./panel";

function makeKit() {
  const params = settings();
  return {
    params,
    desktopGI: params.ssgi,
    garden,
    hero,
    bounce,
    environment,
    beveled,
    library,
    life,
    softSpot,
    combine,
    finish,
    panel,
  };
}
export type Detailed = ReturnType<typeof makeKit>;
export function mount(...args: Parameters<typeof import("../Town2D").mount>) {
  return town(...args, makeKit());
}
