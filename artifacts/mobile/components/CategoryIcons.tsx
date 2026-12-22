import React from 'react';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

export function CategoryArtwork({
  categoryKey,
  size = 44,
}: {
  categoryKey: string;
  size?: number;
}) {
  switch (categoryKey) {
    case 'all':
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <Defs>
            <LinearGradient id="cat-all-main" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#FF5252" />
              <Stop offset="55%" stopColor="#DC1B1C" />
              <Stop offset="100%" stopColor="#F5A83D" />
            </LinearGradient>
            <LinearGradient id="cat-all-accent" x1="28" y1="8" x2="42" y2="22" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#FFD26A" />
              <Stop offset="100%" stopColor="#FF8A3D" />
            </LinearGradient>
          </Defs>
          {/* Large 4-point sparkle */}
          <Path
            d="M21 6C22.4 15.2 26.8 19.6 36 21C26.8 22.4 22.4 26.8 21 36C19.6 26.8 15.2 22.4 6 21C15.2 19.6 19.6 15.2 21 6Z"
            fill="url(#cat-all-main)"
          />
          {/* Inner glossy highlight */}
          <Path
            d="M21 13.5C21.8 17.6 23.9 19.7 28 20.5C23.9 21.3 21.8 23.4 21 27.5C20.2 23.4 18.1 21.3 14 20.5C18.1 19.7 20.2 17.6 21 13.5Z"
            fill="#FFFFFF"
            fillOpacity={0.34}
          />
          {/* Secondary star */}
          <Path
            d="M36.5 29C37.2 32.5 39 34.3 42.5 35C39 35.7 37.2 37.5 36.5 41C35.8 37.5 34 35.7 30.5 35C34 34.3 35.8 32.5 36.5 29Z"
            fill="url(#cat-all-accent)"
          />
          <Circle cx="36" cy="12" r="2.6" fill="#F5A83D" />
        </Svg>
      );

    case 'hotelsdeals':
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <Defs>
            <LinearGradient id="cat-hotel-bldg" x1="8" y1="8" x2="36" y2="42" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#6C63FF" />
              <Stop offset="100%" stopColor="#3B2E9B" />
            </LinearGradient>
            <LinearGradient id="cat-hotel-gold" x1="28" y1="6" x2="44" y2="20" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#FFE082" />
              <Stop offset="100%" stopColor="#F5A83D" />
            </LinearGradient>
          </Defs>
          {/* Boutique hotel building */}
          <Rect x="9" y="13" width="24" height="28" rx="5" fill="url(#cat-hotel-bldg)" />
          {/* Side wing */}
          <Path
            d="M33 22H37.5C39.4 22 41 23.6 41 25.5V41H33V22Z"
            fill="#8D84FF"
            fillOpacity={0.85}
          />
          {/* Windows */}
          <Rect x="14" y="18" width="4.5" height="4.5" rx="1.2" fill="#FFF7DC" />
          <Rect x="23.5" y="18" width="4.5" height="4.5" rx="1.2" fill="#FFF7DC" />
          <Rect x="14" y="25.5" width="4.5" height="4.5" rx="1.2" fill="#FFF7DC" fillOpacity={0.85} />
          <Rect x="23.5" y="25.5" width="4.5" height="4.5" rx="1.2" fill="#FFF7DC" fillOpacity={0.85} />
          {/* Entrance arch */}
          <Path d="M18 41V34.5C18 32.8 19.3 31.5 21 31.5C22.7 31.5 24 32.8 24 34.5V41H18Z" fill="#FFD26A" />
          {/* Floating 5-star badge */}
          <Path
            d="M37 7L38.7 10.6L42.7 11.1L39.8 13.8L40.5 17.8L37 15.8L33.5 17.8L34.2 13.8L31.3 11.1L35.3 10.6L37 7Z"
            fill="url(#cat-hotel-gold)"
          />
        </Svg>
      );

    case 'pub_event':
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <Defs>
            <LinearGradient id="cat-food-dome" x1="8" y1="14" x2="40" y2="36" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#FF8A4C" />
              <Stop offset="60%" stopColor="#EA4C23" />
              <Stop offset="100%" stopColor="#C8281D" />
            </LinearGradient>
            <LinearGradient id="cat-food-plate" x1="6" y1="34" x2="42" y2="40" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#F5A83D" />
              <Stop offset="100%" stopColor="#E07B18" />
            </LinearGradient>
          </Defs>
          {/* Steam wisps */}
          <Path d="M19 13C19 10.5 21 9.5 21 7" stroke="#F5A83D" strokeWidth={2.2} strokeLinecap="round" />
          <Path d="M25 11.5C25 9 27 8 27 5.5" stroke="#FF7043" strokeWidth={2.2} strokeLinecap="round" />
          <Path d="M30.5 13C30.5 11 32 10 32 8" stroke="#F5A83D" strokeWidth={2} strokeLinecap="round" />
          {/* Cloche knob */}
          <Circle cx="24" cy="15.5" r="2.8" fill="#F5A83D" />
          {/* Cloche dome */}
          <Path
            d="M10 33C10 24.7 16.3 18 24 18C31.7 18 38 24.7 38 33H10Z"
            fill="url(#cat-food-dome)"
          />
          {/* Glossy curve highlight */}
          <Path
            d="M15.5 28.5C16.8 24.4 20 21.8 24 21.5"
            stroke="#FFFFFF"
            strokeOpacity={0.45}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
          {/* Serving tray */}
          <Rect x="6" y="34" width="36" height="4.5" rx="2.25" fill="url(#cat-food-plate)" />
        </Svg>
      );

    case 'offer':
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <Defs>
            <LinearGradient id="cat-offer-tag" x1="8" y1="8" x2="40" y2="40" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#FF4081" />
              <Stop offset="55%" stopColor="#DC1B1C" />
              <Stop offset="100%" stopColor="#FF7A2F" />
            </LinearGradient>
          </Defs>
          {/* Rotated price tag */}
          <Path
            d="M22.5 8H36C38.2 8 40 9.8 40 12V25.5C40 26.8 39.5 28.1 38.5 29L25.8 41.7C24.2 43.3 21.7 43.3 20.1 41.7L6.3 27.9C4.7 26.3 4.7 23.8 6.3 22.2L19 9.5C19.9 8.5 21.2 8 22.5 8Z"
            fill="url(#cat-offer-tag)"
          />
          {/* Tag hole */}
          <Circle cx="33" cy="15" r="2.8" fill="#FFF9F2" />
          {/* Crisp % symbol */}
          <Circle cx="18.5" cy="22.5" r="2.6" stroke="#FFFFFF" strokeWidth={2.2} />
          <Circle cx="26.5" cy="30.5" r="2.6" stroke="#FFFFFF" strokeWidth={2.2} />
          <Path d="M27.5 21.5L17.5 31.5" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" />
        </Svg>
      );

    case 'announcement':
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <Defs>
            <LinearGradient id="cat-ann-horn" x1="8" y1="12" x2="36" y2="34" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#26C6DA" />
              <Stop offset="60%" stopColor="#00897B" />
              <Stop offset="100%" stopColor="#1B5E20" />
            </LinearGradient>
          </Defs>
          {/* Handle */}
          <Path
            d="M14 27L16.8 37.5C17.2 39 18.6 40 20.1 39.6C21.6 39.2 22.4 37.7 22 36.2L19.8 28.2"
            fill="#F5A83D"
          />
          {/* Megaphone body */}
          <Path
            d="M9 21.5C9 19.3 10.8 17.5 13 17.5H18.5L32.8 10.6C34.4 9.8 36.3 11 36.3 12.8V31.2C36.3 33 34.4 34.2 32.8 33.4L18.5 26.5H13C10.8 26.5 9 24.7 9 22.5V21.5Z"
            fill="url(#cat-ann-horn)"
          />
          {/* Glossy stripe */}
          <Path d="M21 19.5L31 15" stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={2.2} strokeLinecap="round" />
          {/* Sound waves */}
          <Path d="M40 17.5C41.8 19.2 42.5 21 42.5 22.5C42.5 24 41.8 25.8 40 27.5" stroke="#FF7043" strokeWidth={2.5} strokeLinecap="round" />
          <Path d="M39.5 12.5C41 13.5 42 14.5 42.5 15.5" stroke="#F5A83D" strokeWidth={2.2} strokeLinecap="round" />
        </Svg>
      );

    default:
      return (
        <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <Defs>
            <LinearGradient id="cat-default-gift" x1="8" y1="10" x2="40" y2="40" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#F5A83D" />
              <Stop offset="100%" stopColor="#DC1B1C" />
            </LinearGradient>
          </Defs>
          <Rect x="9" y="18" width="30" height="22" rx="5" fill="url(#cat-default-gift)" />
          <Rect x="7" y="13" width="34" height="7" rx="3" fill="#FF7043" />
          <Rect x="21.5" y="13" width="5" height="27" fill="#FFF7DC" fillOpacity={0.85} />
          <Path d="M24 13C24 9.5 20.5 7 17.5 8.5C15 9.8 16.5 13 20 13H24Z" fill="#FFD26A" />
          <Path d="M24 13C24 9.5 27.5 7 30.5 8.5C33 9.8 31.5 13 28 13H24Z" fill="#FFD26A" />
        </Svg>
      );
  }
}
