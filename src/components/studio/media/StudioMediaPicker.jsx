import { useMemo } from "react";
import useStudioSession from "@/hooks/studio/useStudioSession.js";
import useStudioMediaPage from "@/hooks/studio/useStudioMediaPage.js";
import { mediaMatchesKind } from "@/services/studio/media.js";
import StudioMediaDialog from "./StudioMediaDialog.jsx";
import StudioMediaList from "./StudioMediaList.jsx";
import "./studio-media.css";

const DESCRIPTIONS = {
  image: "Choose a ready image for the portfolio.",
  certificate: "Choose a ready image or PDF for the certification.",
  resume: "Choose a ready PDF for the resume.",
  any: "Choose a ready image or PDF.",
};

// Mount when a content form opens its media picker. The selection is the
// canonical backend metadata record, so callers persist item.id only.
export default function StudioMediaPicker({ kind = "any", close, onSelect }) {
  const state = useStudioMediaPage();
  const { busy } = useStudioSession();
  const items = useMemo(() => (state.data?.items ?? []).filter(item => mediaMatchesKind(item, kind)), [state.data, kind]);
  return (
    <StudioMediaDialog title="Select media" description={DESCRIPTIONS[kind] ?? DESCRIPTIONS.any} close={close} wide>
      <StudioMediaList state={state} items={items} picker disabled={busy} onSelect={item => { onSelect(item); close(); }} />
    </StudioMediaDialog>
  );
}
