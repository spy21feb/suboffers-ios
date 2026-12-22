/**
 * Semantic design tokens for the mobile app.
 *
 * These tokens mirror the naming conventions used in web artifacts (index.css)
 * so that multi-artifact projects share a cohesive visual identity.
 *
 * Replace the placeholder values below with values that match the project's
 * brand. If a sibling web artifact exists, read its index.css and convert the
 * HSL values to hex so both artifacts use the same palette.
 *
 * To add dark mode, add a `dark` key with the same token names.
 * The useColors() hook will automatically pick it up.
 */

const colors = {
  light: {
    text: '#1b1b1b',
    tint: '#dc1b1c',
    background: '#fff9f2',
    foreground: '#1b1b1b',
    card: '#ffffff',
    cardForeground: '#1b1b1b',
    primary: '#dc1b1c',
    primaryForeground: '#ffffff',
    secondary: '#fdecd5',
    secondaryForeground: '#6c3d14',
    muted: '#f6eee6',
    mutedForeground: '#615d59',
    accent: '#f5a83d',
    accentForeground: '#40250a',
    destructive: '#b42318',
    destructiveForeground: '#ffffff',
    border: '#e4ddd6',
    input: '#e4ddd6',
    success: '#286648',
    warning: '#b5760f',
    successBackground: '#e7f4ec',
    rewardEyebrow: '#ffe1bd',
    rewardTrack: 'rgba(255,255,255,0.27)',
    rewardAccent: '#f5a83d',
    scrim: 'rgba(16, 15, 14, 0.42)',
    handle: '#d4c9bf',
    tagChipBorder: '#ef3eb4',
    tagChipActiveBg: 'rgba(220, 27, 28, 0.08)',
    heroBadgeBg: '#7c4dff',
    heroBadgeText: '#ffffff',
    heroCardBg: '#f4f0ea',
    heroCardBorder: 'rgba(224, 210, 190, 0.9)',
    toggleActiveBg: '#273b31',
    toggleActiveText: '#ffffff',
    premiumBgStart: '#49304e',
    premiumBgMid: '#210b31',
    premiumBgEnd: '#42134b',
    premiumBorder: 'rgba(232, 199, 142, 0.78)',
    premiumGold: '#f3d499',
    premiumText: '#fff8f0',
    premiumBadgeBg: 'rgba(243, 212, 153, 0.16)',
  },
  radius: 14,
};

export default colors;
