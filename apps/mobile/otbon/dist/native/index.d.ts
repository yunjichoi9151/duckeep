// 옷본 토큰. 자동 생성 파일이므로 직접 고치지 않는다.
export type OtbonNativeTokens = {
  readonly color: {
    readonly white: string;
    readonly black: string;
    readonly red: {
      readonly "50": string;
      readonly "100": string;
      readonly "200": string;
      readonly "300": string;
      readonly "400": string;
      readonly "500": string;
      readonly "600": string;
      readonly "700": string;
      readonly "800": string;
      readonly "900": string;
      readonly "950": string;
    };
    readonly orange: {
      readonly "50": string;
      readonly "100": string;
      readonly "200": string;
      readonly "300": string;
      readonly "400": string;
      readonly "500": string;
      readonly "600": string;
      readonly "700": string;
      readonly "800": string;
      readonly "900": string;
      readonly "950": string;
    };
    readonly yellow: {
      readonly "50": string;
      readonly "100": string;
      readonly "200": string;
      readonly "300": string;
      readonly "400": string;
      readonly "500": string;
      readonly "600": string;
      readonly "700": string;
      readonly "800": string;
      readonly "900": string;
      readonly "950": string;
    };
    readonly green: {
      readonly "50": string;
      readonly "100": string;
      readonly "200": string;
      readonly "300": string;
      readonly "400": string;
      readonly "500": string;
      readonly "600": string;
      readonly "700": string;
      readonly "800": string;
      readonly "900": string;
      readonly "950": string;
    };
    readonly teal: {
      readonly "50": string;
      readonly "100": string;
      readonly "200": string;
      readonly "300": string;
      readonly "400": string;
      readonly "500": string;
      readonly "600": string;
      readonly "700": string;
      readonly "800": string;
      readonly "900": string;
      readonly "950": string;
    };
    readonly blue: {
      readonly "50": string;
      readonly "100": string;
      readonly "200": string;
      readonly "300": string;
      readonly "400": string;
      readonly "500": string;
      readonly "600": string;
      readonly "700": string;
      readonly "800": string;
      readonly "900": string;
      readonly "950": string;
    };
    readonly purple: {
      readonly "50": string;
      readonly "100": string;
      readonly "200": string;
      readonly "300": string;
      readonly "400": string;
      readonly "500": string;
      readonly "600": string;
      readonly "700": string;
      readonly "800": string;
      readonly "900": string;
      readonly "950": string;
    };
    readonly brand: {
      readonly "50": string;
      readonly "100": string;
      readonly "200": string;
      readonly "300": string;
      readonly "400": string;
      readonly "500": string;
      readonly "600": string;
      readonly "700": string;
      readonly "800": string;
      readonly "900": string;
      readonly "950": string;
    };
    readonly gray: {
      readonly "50": string;
      readonly "100": string;
      readonly "200": string;
      readonly "300": string;
      readonly "400": string;
      readonly "500": string;
      readonly "600": string;
      readonly "700": string;
      readonly "800": string;
      readonly "900": string;
      readonly "950": string;
    };
    readonly bg: {
      readonly canvas: string;
      readonly surface: string;
      readonly surfaceRaised: string;
      readonly subtle: string;
      readonly inverse: string;
      readonly overlay: string;
      readonly success: string;
      readonly successSubtle: string;
      readonly warning: string;
      readonly warningSubtle: string;
      readonly danger: string;
      readonly dangerSubtle: string;
      readonly info: string;
      readonly infoSubtle: string;
      readonly accentStrong: string;
      readonly selected: string;
      readonly thumb: string;
      readonly shimmer: string;
      readonly accent: string;
      readonly accentHover: string;
      readonly accentPressed: string;
      readonly accentSubtle: string;
      readonly accentSubtlePressed: string;
    };
    readonly fg: {
      readonly default: string;
      readonly secondary: string;
      readonly tertiary: string;
      readonly disabled: string;
      readonly inverse: string;
      readonly success: string;
      readonly onSuccess: string;
      readonly warning: string;
      readonly onWarning: string;
      readonly danger: string;
      readonly onDanger: string;
      readonly info: string;
      readonly onInfo: string;
      readonly onAccentStrong: string;
      readonly accent: string;
      readonly accentSubtle: string;
      readonly onAccent: string;
    };
    readonly border: {
      readonly default: string;
      readonly subtle: string;
      readonly strong: string;
      readonly success: string;
      readonly warning: string;
      readonly danger: string;
      readonly info: string;
      readonly focus: string;
      readonly accent: string;
    };
    readonly state: {
      readonly hover: string;
      readonly pressed: string;
    };
  };
  readonly dimension: {
    readonly "0": number;
    readonly "2": number;
    readonly "4": number;
    readonly "6": number;
    readonly "8": number;
    readonly "10": number;
    readonly "12": number;
    readonly "16": number;
    readonly "20": number;
    readonly "24": number;
    readonly "26": number;
    readonly "28": number;
    readonly "32": number;
    readonly "36": number;
    readonly "40": number;
    readonly "44": number;
    readonly "48": number;
    readonly "52": number;
    readonly "56": number;
    readonly "60": number;
    readonly "64": number;
    readonly "80": number;
    readonly "96": number;
  };
  readonly radius: {
    readonly "0": number;
    readonly "2": number;
    readonly "4": number;
    readonly "8": number;
    readonly "10": number;
    readonly "12": number;
    readonly "14": number;
    readonly "16": number;
    readonly "20": number;
    readonly "24": number;
    readonly "28": number;
    readonly "32": number;
    readonly full: number;
    readonly control: number;
    readonly controlLg: number;
    readonly controlXl: number;
    readonly thumbnail: number;
    readonly card: number;
    readonly sheet: number;
    readonly sheetBottom: number;
  };
  readonly borderWidth: {
    readonly "1": number;
    readonly "2": number;
    readonly default: number;
    readonly strong: number;
  };
  readonly duration: {
    readonly "100": number;
    readonly "200": number;
    readonly "300": number;
    readonly "400": number;
  };
  readonly easing: {
    readonly standard: readonly number[];
    readonly enter: readonly number[];
    readonly exit: readonly number[];
  };
  readonly opacity: {
    readonly "40": number;
    readonly "50": number;
    readonly "64": number;
    readonly disabled: number;
    readonly overlay: number;
  };
  readonly fontSize: {
    readonly "12": number;
    readonly "13": number;
    readonly "14": number;
    readonly "15": number;
    readonly "16": number;
    readonly "17": number;
    readonly "18": number;
    readonly "20": number;
    readonly "22": number;
    readonly "24": number;
    readonly "28": number;
    readonly "32": number;
    readonly "40": number;
    readonly "48": number;
  };
  readonly lineHeight: {
    readonly tight: number;
    readonly snug: number;
    readonly normal: number;
    readonly relaxed: number;
  };
  readonly fontWeight: {
    readonly regular: string;
    readonly medium: string;
    readonly semibold: string;
    readonly bold: string;
  };
  readonly letterSpacing: {
    readonly "0": number;
    readonly tight2xs: number;
    readonly tightXs: number;
    readonly tightSm: number;
    readonly tightMd: number;
    readonly tightLg: number;
    readonly tightXl: number;
  };
  readonly font: {
    readonly family: {
      readonly sans: string;
      readonly mono: string;
    };
  };
  readonly size: {
    readonly control: {
      readonly sm: number;
      readonly md: number;
      readonly lg: number;
      readonly xl: number;
    };
    readonly icon: {
      readonly sm: number;
      readonly md: number;
      readonly lg: number;
    };
    readonly touchMin: number;
  };
  readonly space: {
    readonly "2xs": number;
    readonly xs: number;
    readonly sm: number;
    readonly md: number;
    readonly lg: number;
    readonly xl: number;
    readonly "2xl": number;
    readonly "3xl": number;
  };
  readonly focusRing: {
    readonly width: number;
    readonly offset: number;
  };
  readonly z: {
    readonly dropdown: number;
    readonly sticky: number;
    readonly overlay: number;
    readonly modal: number;
    readonly toast: number;
  };
  readonly motion: {
    readonly duration: {
      readonly fast: number;
      readonly normal: number;
      readonly slow: number;
    };
    readonly easing: {
      readonly standard: readonly number[];
      readonly enter: readonly number[];
      readonly exit: readonly number[];
    };
    readonly pressedScale: number;
  };
  readonly type: {
    readonly displayLg: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly displayMd: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly titleLg: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly titleMd: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly titleSm: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly titleXs: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly bodyLg: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly bodyMd: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly bodySm: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly bodyXs: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly bodyReading: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly label2xl: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly labelXl: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly labelLg: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly labelMd: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly labelSm: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly caption: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
  };
  readonly layout: {
    readonly breakpoint: {
      readonly sm: number;
      readonly md: number;
      readonly lg: number;
      readonly xl: number;
    };
    readonly container: {
      readonly default: number;
      readonly wide: number;
      readonly narrow: number;
    };
    readonly margin: {
      readonly mobile: number;
      readonly tablet: number;
      readonly desktop: number;
    };
    readonly gutter: {
      readonly mobile: number;
      readonly desktop: number;
    };
    readonly columns: {
      readonly mobile: number;
      readonly tablet: number;
      readonly desktop: number;
    };
  };
  readonly elevation: {
    readonly "0": string;
    readonly "1": string;
    readonly "2": string;
    readonly "3": string;
  };
  readonly button: {
    readonly radius: number;
    readonly primary: {
      readonly bg: string;
      readonly bgHover: string;
      readonly bgPressed: string;
      readonly fg: string;
    };
    readonly secondary: {
      readonly bg: string;
      readonly fg: string;
    };
    readonly outline: {
      readonly bg: string;
      readonly fg: string;
      readonly border: string;
    };
    readonly ghost: {
      readonly fg: string;
    };
    readonly neutral: {
      readonly bg: string;
      readonly fg: string;
    };
    readonly danger: {
      readonly bg: string;
      readonly fg: string;
    };
    readonly disabled: {
      readonly bg: string;
      readonly fg: string;
    };
    readonly size: {
      readonly sm: {
        readonly height: number;
        readonly paddingX: number;
        readonly type: {
          readonly fontFamily: string;
          readonly fontSize: number;
          readonly fontWeight: string;
          readonly lineHeight: number;
          readonly letterSpacing: number;
        };
        readonly gap: number;
        readonly icon: number;
        readonly radius: number;
      };
      readonly md: {
        readonly height: number;
        readonly paddingX: number;
        readonly type: {
          readonly fontFamily: string;
          readonly fontSize: number;
          readonly fontWeight: string;
          readonly lineHeight: number;
          readonly letterSpacing: number;
        };
        readonly gap: number;
        readonly icon: number;
        readonly radius: number;
      };
      readonly lg: {
        readonly height: number;
        readonly paddingX: number;
        readonly type: {
          readonly fontFamily: string;
          readonly fontSize: number;
          readonly fontWeight: string;
          readonly lineHeight: number;
          readonly letterSpacing: number;
        };
        readonly gap: number;
        readonly icon: number;
        readonly radius: number;
      };
      readonly xl: {
        readonly height: number;
        readonly paddingX: number;
        readonly type: {
          readonly fontFamily: string;
          readonly fontSize: number;
          readonly fontWeight: string;
          readonly lineHeight: number;
          readonly letterSpacing: number;
        };
        readonly gap: number;
        readonly icon: number;
        readonly radius: number;
      };
    };
    readonly fontWeight: string;
  };
  readonly fab: {
    readonly size: number;
    readonly icon: number;
    readonly extendedHeight: number;
    readonly extendedPaddingX: number;
    readonly extendedIcon: number;
    readonly extendedGap: number;
    readonly labelType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly offset: number;
    readonly elevation: string;
    readonly color: {
      readonly bg: string;
      readonly bgPressed: string;
      readonly fg: string;
      readonly neutralBg: string;
      readonly neutralFg: string;
    };
  };
  readonly splitButton: {
    readonly divider: number;
    readonly arrowWidth: number;
  };
  readonly badge: {
    readonly height: number;
    readonly paddingX: number;
    readonly radius: number;
    readonly type: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly fontWeight: string;
    readonly dot: number;
    readonly count: {
      readonly bg: string;
      readonly fg: string;
      readonly fontWeight: string;
    };
    readonly neutral: {
      readonly bg: string;
      readonly fg: string;
    };
    readonly accent: {
      readonly bg: string;
      readonly fg: string;
    };
  };
  readonly tag: {
    readonly height: number;
    readonly paddingX: number;
    readonly gap: number;
    readonly radius: number;
    readonly type: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly icon: number;
    readonly color: {
      readonly bg: string;
      readonly border: string;
      readonly fg: string;
      readonly bgSelected: string;
      readonly fgSelected: string;
      readonly fgDisabled: string;
    };
  };
  readonly avatar: {
    readonly size: {
      readonly xs: number;
      readonly sm: number;
      readonly md: number;
      readonly lg: number;
      readonly xl: number;
    };
    readonly radius: number;
    readonly color: {
      readonly bg: string;
      readonly fg: string;
      readonly border: string;
      readonly ring: string;
    };
  };
  readonly card: {
    readonly radius: number;
    readonly padding: number;
    readonly gap: number;
    readonly color: {
      readonly bg: string;
      readonly border: string;
    };
    readonly elevation: string;
    readonly mediaRadius: number;
  };
  readonly listItem: {
    readonly minHeight: number;
    readonly minHeightCompact: number;
    readonly paddingX: number;
    readonly paddingY: number;
    readonly gap: number;
    readonly titleType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly descriptionType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly color: {
      readonly title: string;
      readonly description: string;
      readonly bgSelected: string;
    };
  };
  readonly divider: {
    readonly width: number;
    readonly thick: number;
    readonly color: {
      readonly default: string;
      readonly thick: string;
    };
  };
  readonly rating: {
    readonly size: {
      readonly sm: {
        readonly icon: number;
        readonly gap: number;
      };
      readonly md: {
        readonly icon: number;
        readonly gap: number;
      };
      readonly lg: {
        readonly icon: number;
        readonly gap: number;
      };
    };
    readonly valueType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly countType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly color: {
      readonly fill: string;
      readonly empty: string;
      readonly value: string;
      readonly count: string;
    };
  };
  readonly accordion: {
    readonly paddingX: number;
    readonly paddingY: number;
    readonly gap: number;
    readonly icon: number;
    readonly titleType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly descriptionType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly contentType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly separatedGap: number;
    readonly separatedRadius: number;
    readonly duration: number;
    readonly color: {
      readonly title: string;
      readonly description: string;
      readonly content: string;
      readonly icon: string;
      readonly divider: string;
      readonly border: string;
    };
  };
  readonly carousel: {
    readonly radius: number;
    readonly gap: number;
    readonly peek: number;
    readonly dot: number;
    readonly dotActive: number;
    readonly dotGap: number;
    readonly counterPaddingX: number;
    readonly counterPaddingY: number;
    readonly counterType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly arrow: number;
    readonly arrowElevation: string;
    readonly duration: number;
    readonly color: {
      readonly dot: string;
      readonly dotActive: string;
      readonly dotOnMedia: string;
      readonly dotActiveOnMedia: string;
      readonly counterBg: string;
      readonly counterFg: string;
      readonly arrowBg: string;
      readonly arrowFg: string;
    };
  };
  readonly timeline: {
    readonly dot: number;
    readonly line: number;
    readonly gap: number;
    readonly itemGap: number;
    readonly titleType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly descriptionType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly timeType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly color: {
      readonly dot: string;
      readonly dotActive: string;
      readonly line: string;
      readonly title: string;
      readonly titlePast: string;
      readonly description: string;
      readonly time: string;
    };
  };
  readonly table: {
    readonly radius: number;
    readonly paddingX: number;
    readonly headPaddingY: number;
    readonly headHeight: number;
    readonly cellPaddingY: number;
    readonly headType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly cellType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly sortIcon: number;
    readonly color: {
      readonly head: string;
      readonly cell: string;
      readonly border: string;
      readonly divider: string;
      readonly rowSelected: string;
      readonly bg: string;
    };
  };
  readonly fileUpload: {
    readonly tile: number;
    readonly radius: number;
    readonly gap: number;
    readonly icon: number;
    readonly countType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly remove: number;
    readonly rowHeight: number;
    readonly rowPaddingX: number;
    readonly thumb: number;
    readonly thumbRadius: number;
    readonly nameType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly metaType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly dropzoneHeight: number;
    readonly dropzoneType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly color: {
      readonly border: string;
      readonly borderDragging: string;
      readonly bgDragging: string;
      readonly icon: string;
      readonly count: string;
      readonly name: string;
      readonly meta: string;
      readonly thumbBg: string;
      readonly removeBg: string;
      readonly removeFg: string;
      readonly error: string;
    };
  };
  readonly toast: {
    readonly radius: number;
    readonly paddingX: number;
    readonly paddingY: number;
    readonly gap: number;
    readonly maxWidth: number;
    readonly offset: number;
    readonly type: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly elevation: string;
    readonly duration: number;
    readonly durationAction: number;
    readonly color: {
      readonly bg: string;
      readonly fg: string;
    };
  };
  readonly dialog: {
    readonly radius: number;
    readonly padding: number;
    readonly gap: number;
    readonly actionsGap: number;
    readonly maxWidth: number;
    readonly maxWidthLg: number;
    readonly margin: number;
    readonly titleType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly bodyType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly elevation: string;
    readonly color: {
      readonly bg: string;
      readonly title: string;
      readonly body: string;
      readonly overlay: string;
    };
  };
  readonly skeleton: {
    readonly radius: number;
    readonly duration: number;
    readonly color: {
      readonly bg: string;
      readonly highlight: string;
    };
  };
  readonly spinner: {
    readonly size: {
      readonly sm: number;
      readonly md: number;
      readonly lg: number;
    };
    readonly duration: number;
    readonly delay: number;
    readonly color: {
      readonly default: string;
      readonly track: string;
    };
  };
  readonly emptyState: {
    readonly icon: number;
    readonly gap: number;
    readonly paddingY: number;
    readonly maxWidth: number;
    readonly titleType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly bodyType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly color: {
      readonly icon: string;
      readonly title: string;
      readonly body: string;
    };
  };
  readonly banner: {
    readonly radius: number;
    readonly padding: number;
    readonly gap: number;
    readonly icon: number;
    readonly titleType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly descriptionType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly color: {
      readonly title: string;
      readonly description: string;
      readonly neutral: {
        readonly bg: string;
        readonly icon: string;
      };
      readonly info: {
        readonly bg: string;
        readonly icon: string;
      };
      readonly success: {
        readonly bg: string;
        readonly icon: string;
      };
      readonly warning: {
        readonly bg: string;
        readonly icon: string;
      };
      readonly danger: {
        readonly bg: string;
        readonly icon: string;
      };
    };
  };
  readonly progressBar: {
    readonly size: {
      readonly sm: number;
      readonly md: number;
      readonly lg: number;
    };
    readonly labelType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly color: {
      readonly track: string;
      readonly fill: string;
      readonly label: string;
    };
    readonly duration: number;
  };
  readonly iconButton: {
    readonly radius: number;
    readonly size: {
      readonly sm: {
        readonly box: number;
        readonly icon: number;
      };
      readonly md: {
        readonly box: number;
        readonly icon: number;
      };
      readonly lg: {
        readonly box: number;
        readonly icon: number;
      };
      readonly xl: {
        readonly box: number;
        readonly icon: number;
      };
    };
  };
  readonly input: {
    readonly radius: number;
    readonly default: {
      readonly bg: string;
      readonly fg: string;
      readonly placeholder: string;
      readonly border: string;
      readonly borderHover: string;
      readonly borderFocus: string;
      readonly borderError: string;
    };
    readonly disabled: {
      readonly bg: string;
      readonly fg: string;
      readonly border: string;
    };
    readonly size: {
      readonly md: {
        readonly height: number;
        readonly radius: number;
      };
      readonly lg: {
        readonly height: number;
        readonly radius: number;
        readonly paddingX: number;
      };
    };
    readonly paddingX: number;
    readonly label: {
      readonly type: {
        readonly fontFamily: string;
        readonly fontSize: number;
        readonly fontWeight: string;
        readonly lineHeight: number;
        readonly letterSpacing: number;
      };
      readonly fg: string;
      readonly gap: number;
    };
    readonly description: {
      readonly type: {
        readonly fontFamily: string;
        readonly fontSize: number;
        readonly fontWeight: string;
        readonly lineHeight: number;
        readonly letterSpacing: number;
      };
      readonly fg: string;
      readonly fgError: string;
      readonly gap: number;
    };
    readonly icon: number;
    readonly textarea: {
      readonly minHeight: number;
      readonly paddingY: number;
    };
    readonly search: {
      readonly bg: string;
      readonly bgFocus: string;
      readonly radius: number;
    };
    readonly valueType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
  };
  readonly searchField: {
    readonly height: number;
    readonly radius: number;
    readonly paddingX: number;
    readonly gap: number;
    readonly icon: number;
    readonly bg: string;
    readonly iconColor: string;
    readonly valueType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
  };
  readonly otp: {
    readonly cellWidth: number;
    readonly cellHeight: number;
    readonly radius: number;
    readonly gap: number;
    readonly valueType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly color: {
      readonly bg: string;
      readonly fg: string;
      readonly border: string;
      readonly borderFocus: string;
      readonly borderError: string;
      readonly caret: string;
    };
  };
  readonly calendar: {
    readonly cell: number;
    readonly day: number;
    readonly padding: number;
    readonly headerHeight: number;
    readonly weekdayHeight: number;
    readonly titleType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly weekdayType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly dayType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly color: {
      readonly title: string;
      readonly weekday: string;
      readonly day: string;
      readonly dayOutside: string;
      readonly today: string;
      readonly selectedBg: string;
      readonly selectedFg: string;
    };
  };
  readonly timePicker: {
    readonly itemHeight: number;
    readonly columnWidth: number;
    readonly gap: number;
    readonly itemRadius: number;
    readonly itemType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly color: {
      readonly item: string;
      readonly itemDisabled: string;
      readonly selectedBg: string;
      readonly selectedFg: string;
    };
  };
  readonly quantityPicker: {
    readonly size: {
      readonly sm: {
        readonly height: number;
        readonly radius: number;
        readonly icon: number;
        readonly valueType: {
          readonly fontFamily: string;
          readonly fontSize: number;
          readonly fontWeight: string;
          readonly lineHeight: number;
          readonly letterSpacing: number;
        };
      };
      readonly md: {
        readonly height: number;
        readonly radius: number;
        readonly icon: number;
        readonly valueType: {
          readonly fontFamily: string;
          readonly fontSize: number;
          readonly fontWeight: string;
          readonly lineHeight: number;
          readonly letterSpacing: number;
        };
      };
      readonly lg: {
        readonly height: number;
        readonly radius: number;
        readonly icon: number;
        readonly valueType: {
          readonly fontFamily: string;
          readonly fontSize: number;
          readonly fontWeight: string;
          readonly lineHeight: number;
          readonly letterSpacing: number;
        };
      };
    };
    readonly valueMinWidth: number;
    readonly valuePaddingX: number;
    readonly color: {
      readonly bg: string;
      readonly border: string;
      readonly borderInvalid: string;
      readonly value: string;
      readonly icon: string;
      readonly disabled: string;
    };
  };
  readonly topBar: {
    readonly height: number;
    readonly heightDesktop: number;
    readonly paddingX: number;
    readonly titleType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly largeTitleType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly color: {
      readonly bg: string;
      readonly fg: string;
      readonly border: string;
    };
  };
  readonly tabBar: {
    readonly height: number;
    readonly icon: number;
    readonly gap: number;
    readonly labelType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly color: {
      readonly bg: string;
      readonly border: string;
      readonly fg: string;
      readonly fgSelected: string;
    };
  };
  readonly tabs: {
    readonly height: number;
    readonly heightSm: number;
    readonly paddingX: number;
    readonly listPaddingX: number;
    readonly indicator: number;
    readonly type: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly typeSm: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly color: {
      readonly fg: string;
      readonly fgSelected: string;
      readonly indicator: string;
      readonly border: string;
    };
  };
  readonly stepper: {
    readonly indicator: number;
    readonly indicatorType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly check: number;
    readonly connector: number;
    readonly gap: number;
    readonly labelType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly titleType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly descriptionType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly color: {
      readonly indicator: string;
      readonly indicatorFg: string;
      readonly indicatorActive: string;
      readonly indicatorActiveFg: string;
      readonly connector: string;
      readonly connectorDone: string;
      readonly label: string;
      readonly labelActive: string;
      readonly description: string;
    };
  };
  readonly pagination: {
    readonly item: number;
    readonly radius: number;
    readonly gap: number;
    readonly icon: number;
    readonly type: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly color: {
      readonly fg: string;
      readonly fgSelected: string;
      readonly bgSelected: string;
      readonly fgDisabled: string;
    };
  };
  readonly breadcrumb: {
    readonly type: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly gap: number;
    readonly separator: number;
    readonly color: {
      readonly link: string;
      readonly current: string;
      readonly separator: string;
    };
  };
  readonly sideNav: {
    readonly width: number;
    readonly paddingX: number;
    readonly itemHeight: number;
    readonly itemPaddingX: number;
    readonly itemRadius: number;
    readonly itemGap: number;
    readonly indent: number;
    readonly icon: number;
    readonly chevron: number;
    readonly sectionGap: number;
    readonly type: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly sectionType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly color: {
      readonly fg: string;
      readonly fgCurrent: string;
      readonly bgCurrent: string;
      readonly section: string;
      readonly icon: string;
    };
  };
  readonly bottomSheet: {
    readonly radius: number;
    readonly paddingX: number;
    readonly paddingBottom: number;
    readonly footerPaddingTop: number;
    readonly handleWidth: number;
    readonly handleHeight: number;
    readonly handleTop: number;
    readonly headerPaddingTop: number;
    readonly headerPaddingBottom: number;
    readonly titleType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly inset: number;
    readonly maxHeight: number;
    readonly maxWidth: number;
    readonly elevation: string;
    readonly color: {
      readonly bg: string;
      readonly handle: string;
      readonly overlay: string;
    };
  };
  readonly tooltip: {
    readonly radius: number;
    readonly paddingX: number;
    readonly paddingY: number;
    readonly offset: number;
    readonly maxWidth: number;
    readonly type: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly delay: number;
    readonly closeDelay: number;
    readonly color: {
      readonly bg: string;
      readonly fg: string;
    };
  };
  readonly menu: {
    readonly radius: number;
    readonly paddingY: number;
    readonly minWidth: number;
    readonly maxWidth: number;
    readonly maxHeight: number;
    readonly itemHeight: number;
    readonly itemPaddingX: number;
    readonly itemGap: number;
    readonly itemType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly icon: number;
    readonly sectionType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly elevation: string;
    readonly color: {
      readonly bg: string;
      readonly border: string;
      readonly itemFg: string;
      readonly itemFgDanger: string;
      readonly itemFgDisabled: string;
      readonly itemCheck: string;
      readonly section: string;
    };
  };
  readonly popover: {
    readonly radius: number;
    readonly padding: number;
    readonly minWidth: number;
    readonly maxWidth: number;
    readonly offset: number;
    readonly gap: number;
    readonly titleType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly descriptionType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly elevation: string;
    readonly color: {
      readonly bg: string;
      readonly border: string;
      readonly title: string;
      readonly description: string;
    };
  };
  readonly drawer: {
    readonly width: number;
    readonly widthWide: number;
    readonly paddingX: number;
    readonly headerHeight: number;
    readonly titleType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly duration: number;
    readonly elevation: string;
    readonly color: {
      readonly bg: string;
      readonly overlay: string;
      readonly title: string;
    };
  };
  readonly selection: {
    readonly box: number;
    readonly borderWidth: number;
    readonly checkboxRadius: number;
    readonly gap: number;
    readonly labelType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly color: {
      readonly border: string;
      readonly bg: string;
      readonly bgChecked: string;
      readonly mark: string;
      readonly borderError: string;
      readonly disabled: string;
      readonly bgDisabled: string;
    };
  };
  readonly switch: {
    readonly size: {
      readonly md: {
        readonly trackWidth: number;
        readonly trackHeight: number;
        readonly thumb: number;
      };
      readonly lg: {
        readonly trackWidth: number;
        readonly trackHeight: number;
        readonly thumb: number;
      };
    };
    readonly color: {
      readonly trackOff: string;
      readonly trackOn: string;
      readonly thumbOff: string;
      readonly thumbOn: string;
      readonly trackDisabled: string;
      readonly thumbDisabled: string;
    };
  };
  readonly segmentedControl: {
    readonly padding: number;
    readonly size: {
      readonly sm: {
        readonly height: number;
        readonly radius: number;
        readonly type: {
          readonly fontFamily: string;
          readonly fontSize: number;
          readonly fontWeight: string;
          readonly lineHeight: number;
          readonly letterSpacing: number;
        };
      };
      readonly md: {
        readonly height: number;
        readonly radius: number;
        readonly type: {
          readonly fontFamily: string;
          readonly fontSize: number;
          readonly fontWeight: string;
          readonly lineHeight: number;
          readonly letterSpacing: number;
        };
      };
      readonly lg: {
        readonly height: number;
        readonly radius: number;
        readonly type: {
          readonly fontFamily: string;
          readonly fontSize: number;
          readonly fontWeight: string;
          readonly lineHeight: number;
          readonly letterSpacing: number;
        };
      };
    };
    readonly color: {
      readonly track: string;
      readonly thumb: string;
      readonly fg: string;
      readonly fgSelected: string;
    };
    readonly elevation: string;
  };
  readonly slider: {
    readonly height: number;
    readonly trackHeight: number;
    readonly thumb: number;
    readonly thumbElevation: string;
    readonly markType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly labelType: {
      readonly fontFamily: string;
      readonly fontSize: number;
      readonly fontWeight: string;
      readonly lineHeight: number;
      readonly letterSpacing: number;
    };
    readonly color: {
      readonly track: string;
      readonly fill: string;
      readonly thumb: string;
      readonly thumbBorder: string;
      readonly fillDisabled: string;
      readonly mark: string;
      readonly label: string;
    };
  };
  readonly textButton: {
    readonly accent: {
      readonly fg: string;
    };
    readonly neutral: {
      readonly fg: string;
      readonly fgHover: string;
    };
    readonly disabled: {
      readonly fg: string;
    };
    readonly underline: {
      readonly thickness: number;
      readonly offset: number;
    };
    readonly size: {
      readonly sm: {
        readonly type: {
          readonly fontFamily: string;
          readonly fontSize: number;
          readonly fontWeight: string;
          readonly lineHeight: number;
          readonly letterSpacing: number;
        };
      };
      readonly md: {
        readonly type: {
          readonly fontFamily: string;
          readonly fontSize: number;
          readonly fontWeight: string;
          readonly lineHeight: number;
          readonly letterSpacing: number;
        };
      };
    };
  };
};
export declare const light: OtbonNativeTokens;
export declare const dark: OtbonNativeTokens;
export declare const themes: { readonly light: OtbonNativeTokens; readonly dark: OtbonNativeTokens };
export default themes;
