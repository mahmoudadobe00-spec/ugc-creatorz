import { Composition, Still } from "remotion";
import { Promo, PROMO_FRAMES } from "./Promo";
import { FeaturePost } from "./Posts";
import { SharePost } from "./SharePost";
import { Story } from "./Story";
import { CreatorStory } from "./CreatorStory";
import { OnePlaceStory } from "./OnePlaceStory";
import { CreatorInvite } from "./CreatorInvite";

export const Root = () => (
  <>
    <Composition id="Promo" component={Promo} durationInFrames={PROMO_FRAMES} fps={30} width={1080} height={1920} />
    <Still id="CreatorInvite" component={CreatorInvite} width={1080} height={1350} />
    <Still id="OnePlaceStory" component={OnePlaceStory} width={1080} height={1920} />
    <Still id="CreatorStory" component={CreatorStory} width={1080} height={1920} />
    <Still id="Story" component={Story} width={1080} height={1920} />
    <Still id="SharePost" component={SharePost} width={1080} height={1080} />
    <Still id="Post" component={FeaturePost} width={1080} height={1080} defaultProps={{ index: 0 }} />
  </>
);
