export const STREAMLIT_URL = "https://daily-market-brief.streamlit.app";
export const GITHUB_URL = "https://github.com/FinnLeigland/Daily-Market-Brief";

export type NavItem = {
  href: string;
  label: string;
  icon: IconName;
  /** sections listed in the ⌘K palette, as [anchor id, title] */
  sections?: [string, string][];
  external?: boolean;
  soon?: boolean;
};

export type IconName = "home" | "globe" | "rotate" | "target" | "layers" | "flask" | "briefcase" | "book";

export const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: "Brief",
    items: [
      {
        href: "/app",
        label: "Dashboard",
        icon: "home",
        sections: [
          ["pulse", "Market pulse"],
          ["sectors", "Sectors to watch"],
          ["reading", "Worth reading"],
        ],
      },
      {
        href: "/app/macro",
        label: "Macro & Regime",
        icon: "globe",
        sections: [
          ["summary", "Model & market summary"],
          ["monitor", "Monitored signals"],
          ["growth", "Growth & jobs"],
          ["inflation", "Inflation & rates"],
          ["recession", "Recession risk"],
          ["playbook", "Regime playbook"],
        ],
      },
      {
        href: "/app/rotation",
        label: "Sector Rotation",
        icon: "rotate",
        sections: [
          ["overview", "Where money is moving"],
          ["scoreboard", "Relative-strength scoreboard"],
          ["race", "Leadership race"],
          ["rrg", "Relative rotation graph"],
          ["risk", "Risk appetite"],
        ],
      },
      {
        href: "/app/screen",
        label: "Equity Screen",
        icon: "target",
        sections: [
          ["picks", "Today's picks"],
          ["catalysts", "Catalysts"],
          ["backtest", "Has this kind of pick worked?"],
          ["record", "Track record"],
        ],
      },
    ],
  },
  {
    group: "Research",
    items: [
      { href: "/app/micro", label: "Micro", icon: "layers", soon: true },
      { href: "/app/stock-lab", label: "Stock Lab", icon: "flask", soon: true },
      { href: "/app/desk", label: "Analyst Desk", icon: "briefcase", soon: true },
    ],
  },
  {
    group: "About",
    items: [{ href: "/app/methodology", label: "Methodology", icon: "book" }],
  },
];
