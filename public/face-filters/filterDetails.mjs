import * as Glasses from "./Glasses/runEffect.mjs";
import * as Mask from "./Mask/runEffect.mjs";
import * as Bunny from "./Bunny/runEffect.mjs";
import * as Frown_Beard from "./Frown_Beard/runEffect.mjs";
import * as Mouth_Draw from "./Mouth_Draw/runEffect.mjs";
export const facialEffects = [
  { name: "None", value: "None", runEffect: null },
  { name: "Mask", value: "Mask", runEffect: Mask.runEffect },
  { name: "Glasses", value: "Glasses", runEffect: Glasses.runEffect },
  { name: "Bunny", value: "Bunny", runEffect: Bunny.runEffect },
  { name: "Frown Beard", value: "Frown Beard", runEffect: Frown_Beard.runEffect },
  { name: "Mouth Draw", value: "Mouth Draw", runEffect: Mouth_Draw.runEffect },
];