import type { ComponentType } from "react";
import { CoverGate } from "./CoverGate";
import { MusicPlayer } from "./MusicPlayer";
import type { LoadedTemplate } from "./registry";
import type { ViewContent, ViewContext, ViewMusic } from "./types";

// The renderer works for templates of any category, so inside it a section is "some
// section of some category". Each component still only receives the data of its own key.
type AnySectionProps = { data: unknown; content: ViewContent<never>; ctx: ViewContext };

interface InvitationRendererProps {
  template: LoadedTemplate;
  /** Data of the ENABLED sections only (pickEnabledSections / public API). */
  content: Record<string, unknown>;
  ctx: ViewContext;
  music: ViewMusic | null;
}

/**
 * Draws an invitation with a template (docs/features/03-template.md §4, fitur 07 §7):
 * the template's Layout, then every enabled section in the template's sectionOrder,
 * skipping disabled ones (rule §5.4). The first section (always "cover") goes into
 * CoverGate, which keeps the page closed until the guest presses "Buka Undangan".
 *
 * Server component: the sections render on the server; only the interactive parts
 * (CoverGate, countdown, RSVP form, copy buttons, music) run in the browser.
 */
export function InvitationRenderer({ template, content, ctx, music }: InvitationRendererProps) {
  const { meta, module } = template;
  const { Layout } = module;
  const sections = module.sections as Record<string, ComponentType<AnySectionProps>>;
  const viewContent = content as ViewContent<never>;

  const [coverKey, ...restKeys] = meta.sectionOrder.filter((key) => content[key] !== undefined);

  function renderSection(key: string) {
    const Section = sections[key];
    if (!Section) return null; // unreachable: TemplateModule requires every section
    return (
      <div key={key} data-section={key}>
        <Section data={content[key]} content={viewContent} ctx={ctx} />
      </div>
    );
  }

  return (
    <Layout content={viewContent} ctx={ctx}>
      <CoverGate cover={coverKey ? renderSection(coverKey) : null}>
        {restKeys.map(renderSection)}
        {music ? <MusicPlayer src={music.url} className={module.musicPlayerClassName} /> : null}
      </CoverGate>
    </Layout>
  );
}
