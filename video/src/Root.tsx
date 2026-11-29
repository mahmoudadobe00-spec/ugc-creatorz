import { Composition, Still } from "remotion";
import { Promo, PROMO_FRAMES } from "./Promo";
import { FeaturePost } from "./Posts";

export const Root = () => (
  <>
    <Composition id="Promo" component={Promo} durationInFrames={PROMO_FRAMES} fps={30} width={1080} height={1920} />
    <Still id="Post" component={FeaturePost} width={1080} height={1080} defaultProps={{ index: 0 }} />
  </>
);
