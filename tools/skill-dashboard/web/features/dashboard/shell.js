// The frame around every page (Graphite's AppShell): a sidebar with Slate's
// mark, name and page links, and the page column beside it.

import { COPY } from "../../content.js";
import { NavList } from "../../controls.js";
import { h, svg } from "../../ui.js";

const NAV_ICONS = { overview: "layout", skills: "box" };

// Graphite's tile with an S, in viewBox units (web/favicon.svg is the same drawing).
const MARK = {
  tile: "M8 0h16a8 8 0 018 8v16a8 8 0 01-8 8H8a8 8 0 01-8-8V8a8 8 0 018-8z",
  glyph: "M20.8 11.6c-.9-1.7-2.7-2.6-4.9-2.6-2.7 0-4.6 1.4-4.6 3.4 0 4.8 9.6 2.5 9.6 7.3 0 2-2 3.4-4.8 3.4-2.3 0-4.2-.9-5.1-2.6",
};

const BrandMark = () => svg("svg", { class: "brand__mark", viewBox: "0 0 32 32", "aria-hidden": "true" },
  svg("path", { class: "brand__tile", d: MARK.tile }), svg("path", { class: "brand__glyph", d: MARK.glyph }));

const Brand = () => h("div", { class: "brand" }, BrandMark(),
  h("div", { class: "brand__text" },
    h("span", { class: "brand__name" }, COPY.app.name),
    h("span", { class: "brand__tagline" }, COPY.app.tagline)));

/** routes: { view: href }; current: the view on screen. */
export const Sidebar = ({ routes, current }) => h("aside", { class: "sidebar" },
  h("div", { class: "sidebar__inner" }, Brand(),
    NavList({ label: COPY.nav.label, items: Object.entries(routes).map(([view, href]) =>
      ({ href, label: COPY.nav[view], icon: NAV_ICONS[view], current: view === current })) })));

/** The page column beside the sidebar. */
export const PageColumn = (...children) => h("main", { class: "page" }, h("div", { class: "page__inner" }, children));
