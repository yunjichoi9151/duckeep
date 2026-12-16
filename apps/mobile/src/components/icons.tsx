// 시안과 같은 선 아이콘(24 격자). 색은 color로 받는다.
import type { ColorValue } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";

// 옷본 컴포넌트에 넘기면 size·color를 옷본이 채운다(withIcon)
type P = { size?: number; color?: ColorValue; filled?: boolean; strokeWidth?: number };
const base = (size: number) => ({ width: size, height: size, viewBox: "0 0 24 24" });
const line = (color: ColorValue = "#303233", w = 1.8) => ({ stroke: color, strokeWidth: w, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" });

export function HomeIcon({ size = 25, color, filled, strokeWidth }: P) {
  return (
    <Svg {...base(size)}>
      <Path d="M3.5 10.5 12 4l8.5 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-4v-6h-6v6H5A1.5 1.5 0 0 1 3.5 19z" {...line(color, strokeWidth)} fill={filled ? (color ?? "#303233") : "none"} />
    </Svg>
  );
}
export function CalendarIcon({ size = 25, color, strokeWidth }: P) {
  return (
    <Svg {...base(size)}>
      <Rect x={3.5} y={5} width={17} height={15.5} rx={2.5} {...line(color, strokeWidth)} />
      <Path d="M3.5 10h17M8 3v4M16 3v4" {...line(color, strokeWidth)} />
    </Svg>
  );
}
export function SearchIcon({ size = 25, color, strokeWidth }: P) {
  return (
    <Svg {...base(size)}>
      <Circle cx={11} cy={11} r={6.5} {...line(color, strokeWidth)} />
      <Path d="m20 20-4-4" {...line(color, strokeWidth)} />
    </Svg>
  );
}
export function PersonIcon({ size = 25, color, strokeWidth }: P) {
  return (
    <Svg {...base(size)}>
      <Circle cx={12} cy={8.5} r={3.8} {...line(color, strokeWidth)} />
      <Path d="M4.5 20c1.2-3.6 4-5.3 7.5-5.3s6.3 1.7 7.5 5.3" {...line(color, strokeWidth)} />
    </Svg>
  );
}
export function PlusIcon({ size = 22, color, strokeWidth = 2.4 }: P) {
  return (
    <Svg {...base(size)}>
      <Path d="M12 5v14M5 12h14" {...line(color, strokeWidth)} />
    </Svg>
  );
}
export function BookmarkIcon({ size = 20, color, filled, strokeWidth }: P) {
  return (
    <Svg {...base(size)}>
      <Path d="M6.5 3.5h11a1 1 0 0 1 1 1v16l-6.5-4.2-6.5 4.2v-16a1 1 0 0 1 1-1Z" {...line(color, strokeWidth)} fill={filled ? (color ?? "#303233") : "none"} />
    </Svg>
  );
}
export function HeartIcon({ size = 20, color, filled }: P) {
  return (
    <Svg {...base(size)}>
      <Path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z" {...line(color)} fill={filled ? (color ?? "#303233") : "none"} />
    </Svg>
  );
}
export function ChevronIcon({ size = 18, color, dir = "right" }: P & { dir?: "left" | "right" }) {
  return (
    <Svg {...base(size)}>
      <Path d={dir === "right" ? "M9 6l6 6-6 6" : "M15 5l-7 7 7 7"} {...line(color, 2)} />
    </Svg>
  );
}
export function CameraIcon({ size = 24, color }: P) {
  return (
    <Svg {...base(size)}>
      <Path d="M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.5-2h5L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" {...line(color)} />
      <Circle cx={12} cy={12.5} r={3.5} {...line(color)} />
    </Svg>
  );
}
export function LinkIcon({ size = 19, color }: P) {
  return (
    <Svg {...base(size)}>
      <Path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" {...line(color)} />
    </Svg>
  );
}
