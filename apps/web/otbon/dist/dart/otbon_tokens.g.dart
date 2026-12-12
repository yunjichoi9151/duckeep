// 옷본 토큰. 자동 생성 파일이므로 직접 고치지 않는다.
// ignore_for_file: lines_longer_than_80_chars
import 'package:flutter/widgets.dart';

/// 옷본 토큰 전체. `OtbonTheme.of(context)`로 받는다.
@immutable
class OtbonTokens {
  const OtbonTokens({
    required this.color,
    required this.dimension,
    required this.radius,
    required this.borderWidth,
    required this.duration,
    required this.easing,
    required this.opacity,
    required this.fontSize,
    required this.lineHeight,
    required this.fontWeight,
    required this.letterSpacing,
    required this.font,
    required this.size,
    required this.space,
    required this.focusRing,
    required this.z,
    required this.motion,
    required this.type,
    required this.layout,
    required this.elevation,
    required this.button,
    required this.fab,
    required this.splitButton,
    required this.badge,
    required this.tag,
    required this.avatar,
    required this.card,
    required this.listItem,
    required this.divider,
    required this.rating,
    required this.accordion,
    required this.carousel,
    required this.timeline,
    required this.table,
    required this.fileUpload,
    required this.toast,
    required this.dialog,
    required this.skeleton,
    required this.spinner,
    required this.emptyState,
    required this.banner,
    required this.progressBar,
    required this.iconButton,
    required this.input,
    required this.searchField,
    required this.otp,
    required this.calendar,
    required this.timePicker,
    required this.quantityPicker,
    required this.topBar,
    required this.tabBar,
    required this.tabs,
    required this.stepper,
    required this.pagination,
    required this.breadcrumb,
    required this.sideNav,
    required this.bottomSheet,
    required this.tooltip,
    required this.menu,
    required this.popover,
    required this.drawer,
    required this.selection,
    required this.toggle,
    required this.segmentedControl,
    required this.slider,
    required this.textButton,
  });

  final OtbonColorTokens color;
  final OtbonDimensionTokens dimension;
  final OtbonRadiusTokens radius;
  final OtbonBorderWidthTokens borderWidth;
  final OtbonDurationTokens duration;
  final OtbonEasingTokens easing;
  final OtbonOpacityTokens opacity;
  final OtbonFontSizeTokens fontSize;
  final OtbonLineHeightTokens lineHeight;
  final OtbonFontWeightTokens fontWeight;
  final OtbonLetterSpacingTokens letterSpacing;
  final OtbonFontTokens font;
  final OtbonSizeTokens size;
  final OtbonSpaceTokens space;
  final OtbonFocusRingTokens focusRing;
  final OtbonZTokens z;
  final OtbonMotionTokens motion;
  final OtbonTypeTokens type;
  final OtbonLayoutTokens layout;
  final OtbonElevationTokens elevation;
  final OtbonButtonTokens button;
  final OtbonFabTokens fab;
  final OtbonSplitButtonTokens splitButton;
  final OtbonBadgeTokens badge;
  final OtbonTagTokens tag;
  final OtbonAvatarTokens avatar;
  final OtbonCardTokens card;
  final OtbonListItemTokens listItem;
  final OtbonDividerTokens divider;
  final OtbonRatingTokens rating;
  final OtbonAccordionTokens accordion;
  final OtbonCarouselTokens carousel;
  final OtbonTimelineTokens timeline;
  final OtbonTableTokens table;
  final OtbonFileUploadTokens fileUpload;
  final OtbonToastTokens toast;
  final OtbonDialogTokens dialog;
  final OtbonSkeletonTokens skeleton;
  final OtbonSpinnerTokens spinner;
  final OtbonEmptyStateTokens emptyState;
  final OtbonBannerTokens banner;
  final OtbonProgressBarTokens progressBar;
  final OtbonIconButtonTokens iconButton;
  final OtbonInputTokens input;
  final OtbonSearchFieldTokens searchField;
  final OtbonOtpTokens otp;
  final OtbonCalendarTokens calendar;
  final OtbonTimePickerTokens timePicker;
  final OtbonQuantityPickerTokens quantityPicker;
  final OtbonTopBarTokens topBar;
  final OtbonTabBarTokens tabBar;
  final OtbonTabsTokens tabs;
  final OtbonStepperTokens stepper;
  final OtbonPaginationTokens pagination;
  final OtbonBreadcrumbTokens breadcrumb;
  final OtbonSideNavTokens sideNav;
  final OtbonBottomSheetTokens bottomSheet;
  final OtbonTooltipTokens tooltip;
  final OtbonMenuTokens menu;
  final OtbonPopoverTokens popover;
  final OtbonDrawerTokens drawer;
  final OtbonSelectionTokens selection;
  final OtbonToggleTokens toggle;
  final OtbonSegmentedControlTokens segmentedControl;
  final OtbonSliderTokens slider;
  final OtbonTextButtonTokens textButton;
}

/// text-button
@immutable
class OtbonTextButtonTokens {
  const OtbonTextButtonTokens({
    required this.accent,
    required this.neutral,
    required this.disabled,
    required this.underline,
    required this.size,
  });

  final OtbonTextButtonFgTokens accent;
  final OtbonTextButtonNeutralTokens neutral;
  final OtbonTextButtonFgTokens disabled;
  final OtbonTextButtonUnderlineTokens underline;
  final OtbonTextButtonSizeTokens size;
}

/// size
@immutable
class OtbonTextButtonSizeTokens {
  const OtbonTextButtonSizeTokens({
    required this.sm,
    required this.md,
  });

  final OtbonTextButtonSizeValueTokens sm;
  final OtbonTextButtonSizeValueTokens md;
}

/// sm
@immutable
class OtbonTextButtonSizeValueTokens {
  const OtbonTextButtonSizeValueTokens({
    required this.type,
  });

  final TextStyle type;
}

/// underline
@immutable
class OtbonTextButtonUnderlineTokens {
  const OtbonTextButtonUnderlineTokens({
    required this.thickness,
    required this.offset,
  });

  final double thickness;
  final double offset;
}

/// neutral
@immutable
class OtbonTextButtonNeutralTokens {
  const OtbonTextButtonNeutralTokens({
    required this.fg,
    required this.fgHover,
  });

  final Color fg;
  final Color fgHover;
}

/// accent
@immutable
class OtbonTextButtonFgTokens {
  const OtbonTextButtonFgTokens({
    required this.fg,
  });

  final Color fg;
}

/// slider
@immutable
class OtbonSliderTokens {
  const OtbonSliderTokens({
    required this.height,
    required this.trackHeight,
    required this.thumb,
    required this.thumbElevation,
    required this.markType,
    required this.labelType,
    required this.color,
  });

  /// 누르는 영역. 토스 40, Seed 26
  final double height;
  /// Seed·원티드 4, 토스 5
  final double trackHeight;
  /// 토스 24, Seed·원티드 20
  final double thumb;
  final List<BoxShadow> thumbElevation;
  /// 눈금 글자. 토스 13/500, Seed 13
  final TextStyle markType;
  final TextStyle labelType;
  final OtbonSliderColorTokens color;
}

/// color
@immutable
class OtbonSliderColorTokens {
  const OtbonSliderColorTokens({
    required this.track,
    required this.fill,
    required this.thumb,
    required this.thumbBorder,
    required this.fillDisabled,
    required this.mark,
    required this.label,
  });

  final Color track;
  final Color fill;
  /// 흰 손잡이 + 그림자(토스). 다크는 바탕보다 밝은 회색
  final Color thumb;
  final Color thumbBorder;
  final Color fillDisabled;
  final Color mark;
  final Color label;
}

/// segmented-control
@immutable
class OtbonSegmentedControlTokens {
  const OtbonSegmentedControlTokens({
    required this.padding,
    required this.size,
    required this.color,
    required this.elevation,
  });

  /// 토스 4·5, 원티드 4, Seed 4
  final double padding;
  final OtbonSegmentedControlSizeTokens size;
  final OtbonSegmentedControlColorTokens color;
  /// 토스 0 1 2 9%, 원티드 xsmall
  final List<BoxShadow> elevation;
}

/// color
@immutable
class OtbonSegmentedControlColorTokens {
  const OtbonSegmentedControlColorTokens({
    required this.track,
    required this.thumb,
    required this.fg,
    required this.fgSelected,
  });

  /// 토스 남색 5%, 원티드 회색 면
  final Color track;
  /// 흰 손잡이 + 옅은 그림자(토스·원티드). 다크는 바탕보다 밝은 회색
  final Color thumb;
  /// 토스 회색 600, 굵기 500
  final Color fg;
  /// 굵기 600
  final Color fgSelected;
}

/// size
@immutable
class OtbonSegmentedControlSizeTokens {
  const OtbonSegmentedControlSizeTokens({
    required this.sm,
    required this.md,
    required this.lg,
  });

  final OtbonSegmentedControlSizeValueTokens sm;
  final OtbonSegmentedControlSizeValueTokens md;
  final OtbonSegmentedControlSizeValueTokens lg;
}

/// sm
@immutable
class OtbonSegmentedControlSizeValueTokens {
  const OtbonSegmentedControlSizeValueTokens({
    required this.height,
    required this.radius,
    required this.type,
  });

  final double height;
  /// 원티드 32→10
  final double radius;
  final TextStyle type;
}

/// switch
@immutable
class OtbonToggleTokens {
  const OtbonToggleTokens({
    required this.size,
    required this.color,
  });

  final OtbonToggleSizeTokens size;
  final OtbonToggleColorTokens color;
}

/// color
@immutable
class OtbonToggleColorTokens {
  const OtbonToggleColorTokens({
    required this.trackOff,
    required this.trackOn,
    required this.thumbOff,
    required this.thumbOn,
    required this.trackDisabled,
    required this.thumbDisabled,
  });

  final Color trackOff;
  final Color trackOn;
  final Color thumbOff;
  final Color thumbOn;
  final Color trackDisabled;
  final Color thumbDisabled;
}

/// size
@immutable
class OtbonToggleSizeTokens {
  const OtbonToggleSizeTokens({
    required this.md,
    required this.lg,
  });

  final OtbonToggleSizeValueTokens md;
  final OtbonToggleSizeValueTokens lg;
}

/// md
@immutable
class OtbonToggleSizeValueTokens {
  const OtbonToggleSizeValueTokens({
    required this.trackWidth,
    required this.trackHeight,
    required this.thumb,
  });

  final double trackWidth;
  final double trackHeight;
  final double thumb;
}

/// selection
@immutable
class OtbonSelectionTokens {
  const OtbonSelectionTokens({
    required this.box,
    required this.borderWidth,
    required this.checkboxRadius,
    required this.gap,
    required this.labelType,
    required this.color,
  });

  final double box;
  final double borderWidth;
  final double checkboxRadius;
  /// 상자와 라벨 사이
  final double gap;
  final TextStyle labelType;
  final OtbonSelectionColorTokens color;
}

/// color
@immutable
class OtbonSelectionColorTokens {
  const OtbonSelectionColorTokens({
    required this.border,
    required this.bg,
    required this.bgChecked,
    required this.mark,
    required this.borderError,
    required this.disabled,
    required this.bgDisabled,
  });

  final Color border;
  final Color bg;
  final Color bgChecked;
  final Color mark;
  final Color borderError;
  final Color disabled;
  final Color bgDisabled;
}

/// drawer
@immutable
class OtbonDrawerTokens {
  const OtbonDrawerTokens({
    required this.width,
    required this.widthWide,
    required this.paddingX,
    required this.headerHeight,
    required this.titleType,
    required this.duration,
    required this.elevation,
    required this.color,
  });

  /// 앱·좁은 웹. 화면의 85%를 넘지 않는다(Seed 80%)
  final double width;
  /// 넓은 웹(Seed small 480)
  final double widthWide;
  /// BottomSheet와 같음(Seed 24)
  final double paddingX;
  /// TopBar와 같은 높이
  final double headerHeight;
  /// 18 bold. Seed t8
  final TextStyle titleType;
  final Duration duration;
  final List<BoxShadow> elevation;
  final OtbonDrawerColorTokens color;
}

/// color
@immutable
class OtbonDrawerColorTokens {
  const OtbonDrawerColorTokens({
    required this.bg,
    required this.overlay,
    required this.title,
  });

  final Color bg;
  final Color overlay;
  final Color title;
}

/// popover
@immutable
class OtbonPopoverTokens {
  const OtbonPopoverTokens({
    required this.radius,
    required this.padding,
    required this.minWidth,
    required this.maxWidth,
    required this.offset,
    required this.gap,
    required this.titleType,
    required this.descriptionType,
    required this.elevation,
    required this.color,
  });

  /// 원티드 12(기본)·16(직접 꾸밈), Seed 20
  final double radius;
  /// 원티드 직접 꾸밈 16
  final double padding;
  /// Menu와 같음
  final double minWidth;
  /// 원티드 360, Seed 480보다 좁게: 화면 안의 짧은 설명
  final double maxWidth;
  /// 원티드 10, Seed 8
  final double offset;
  /// 제목과 설명 사이
  final double gap;
  /// 16 bold. 원티드 15 bold
  final TextStyle titleType;
  final TextStyle descriptionType;
  final List<BoxShadow> elevation;
  final OtbonPopoverColorTokens color;
}

/// color
@immutable
class OtbonPopoverColorTokens {
  const OtbonPopoverColorTokens({
    required this.bg,
    required this.border,
    required this.title,
    required this.description,
  });

  final Color bg;
  final Color border;
  final Color title;
  final Color description;
}

/// menu
@immutable
class OtbonMenuTokens {
  const OtbonMenuTokens({
    required this.radius,
    required this.paddingY,
    required this.minWidth,
    required this.maxWidth,
    required this.maxHeight,
    required this.itemHeight,
    required this.itemPaddingX,
    required this.itemGap,
    required this.itemType,
    required this.icon,
    required this.sectionType,
    required this.elevation,
    required this.color,
  });

  /// 토스·Seed 20
  final double radius;
  /// 위아래 여백(토스 10, Seed 8). 항목 면은 좌우 끝까지 닿는다
  final double paddingY;
  /// Seed small 200, Montage 최소 140
  final double minWidth;
  /// Montage 최대 320
  final double maxWidth;
  /// 넘으면 스크롤(Montage 400, Seed 480)
  final double maxHeight;
  /// 48. Montage 48, Seed 46
  final double itemHeight;
  /// 토스·원티드 20
  final double itemPaddingX;
  final double itemGap;
  final TextStyle itemType;
  final double icon;
  final TextStyle sectionType;
  final List<BoxShadow> elevation;
  final OtbonMenuColorTokens color;
}

/// color
@immutable
class OtbonMenuColorTokens {
  const OtbonMenuColorTokens({
    required this.bg,
    required this.border,
    required this.itemFg,
    required this.itemFgDanger,
    required this.itemFgDisabled,
    required this.itemCheck,
    required this.section,
  });

  final Color bg;
  /// 다크 모드에서 떠 있는 면과 바탕을 가른다(Montage도 1px 테두리 + 그림자)
  final Color border;
  final Color itemFg;
  final Color itemFgDanger;
  final Color itemFgDisabled;
  final Color itemCheck;
  final Color section;
}

/// tooltip
@immutable
class OtbonTooltipTokens {
  const OtbonTooltipTokens({
    required this.radius,
    required this.paddingX,
    required this.paddingY,
    required this.offset,
    required this.maxWidth,
    required this.type,
    required this.delay,
    required this.closeDelay,
    required this.color,
  });

  final double radius;
  final double paddingX;
  final double paddingY;
  final double offset;
  /// Montage 280
  final double maxWidth;
  final TextStyle type;
  /// 마우스를 올린 뒤 나타나기까지(Montage 200). 한 번 뜬 뒤 옆 요소로 옮기면 바로
  final Duration delay;
  /// 벗어난 뒤 사라지기까지(Montage 250)
  final Duration closeDelay;
  final OtbonTooltipColorTokens color;
}

/// color
@immutable
class OtbonTooltipColorTokens {
  const OtbonTooltipColorTokens({
    required this.bg,
    required this.fg,
  });

  final Color bg;
  final Color fg;
}

/// bottom-sheet
@immutable
class OtbonBottomSheetTokens {
  const OtbonBottomSheetTokens({
    required this.radius,
    required this.paddingX,
    required this.paddingBottom,
    required this.footerPaddingTop,
    required this.handleWidth,
    required this.handleHeight,
    required this.handleTop,
    required this.headerPaddingTop,
    required this.headerPaddingBottom,
    required this.titleType,
    required this.inset,
    required this.maxHeight,
    required this.maxWidth,
    required this.elevation,
    required this.color,
  });

  /// 위 두 모서리. 테마 모양을 따른다: rounded 28, pill 32, sharp 8. 토스 28, 원티드(Montage) 32, Seed 24, 오늘의집 16(component-metrics 16절)
  final double radius;
  /// 내용 좌우(토스 24, 원티드 20, Seed 16)
  final double paddingX;
  /// 기기 안전 영역(홈 표시줄)에 더한다
  final double paddingBottom;
  /// 하단 고정 버튼 위(Seed 12)
  final double footerPaddingTop;
  final double handleWidth;
  final double handleHeight;
  /// 면 위 가장자리에서 손잡이까지(Seed 6)
  final double handleTop;
  /// 면 위에서 제목까지. 손잡이는 이 여백 안에 떠 있다(Seed 24)
  final double headerPaddingTop;
  /// 제목 아래(Seed 16)
  final double headerPaddingBottom;
  final TextStyle titleType;
  /// 화면 양옆·아래에서 띄우는 거리. 기본 0(아래에 붙음: 원티드·오늘의집·Seed). 토스처럼 띄우려면 테마에서 10
  final double inset;
  /// 화면 높이 대비
  final double maxHeight;
  /// 넓은 화면에서 가운데. Seed·Montage 모두 480
  final double maxWidth;
  final List<BoxShadow> elevation;
  final OtbonBottomSheetColorTokens color;
}

/// color
@immutable
class OtbonBottomSheetColorTokens {
  const OtbonBottomSheetColorTokens({
    required this.bg,
    required this.handle,
    required this.overlay,
  });

  final Color bg;
  final Color handle;
  final Color overlay;
}

/// side-nav
@immutable
class OtbonSideNavTokens {
  const OtbonSideNavTokens({
    required this.width,
    required this.paddingX,
    required this.itemHeight,
    required this.itemPaddingX,
    required this.itemRadius,
    required this.itemGap,
    required this.indent,
    required this.icon,
    required this.chevron,
    required this.sectionGap,
    required this.type,
    required this.sectionType,
    required this.color,
  });

  /// 토스페이먼츠 개발자센터 236
  final double width;
  /// 토스페이먼츠 8
  final double paddingX;
  /// 토스페이먼츠 34
  final double itemHeight;
  /// 토스페이먼츠 12
  final double itemPaddingX;
  /// 토스페이먼츠 10
  final double itemRadius;
  /// 토스페이먼츠 1
  final double itemGap;
  /// 하위 항목 왼쪽 여백(토스페이먼츠 28)
  final double indent;
  final double icon;
  /// 토스페이먼츠 16
  final double chevron;
  final double sectionGap;
  /// 토스페이먼츠 14/500
  final TextStyle type;
  final TextStyle sectionType;
  final OtbonSideNavColorTokens color;
}

/// color
@immutable
class OtbonSideNavColorTokens {
  const OtbonSideNavColorTokens({
    required this.fg,
    required this.fgCurrent,
    required this.bgCurrent,
    required this.section,
    required this.icon,
  });

  final Color fg;
  final Color fgCurrent;
  /// 토스페이먼츠 네이비 5%
  final Color bgCurrent;
  final Color section;
  final Color icon;
}

/// breadcrumb
@immutable
class OtbonBreadcrumbTokens {
  const OtbonBreadcrumbTokens({
    required this.type,
    required this.gap,
    required this.separator,
    required this.color,
  });

  /// 오늘의집 15/18. 본문보다 한 단계 작게
  final TextStyle type;
  /// 오늘의집 5
  final double gap;
  /// 오늘의집 10
  final double separator;
  final OtbonBreadcrumbColorTokens color;
}

/// color
@immutable
class OtbonBreadcrumbColorTokens {
  const OtbonBreadcrumbColorTokens({
    required this.link,
    required this.current,
    required this.separator,
  });

  final Color link;
  final Color current;
  /// 꾸밈. 오늘의집 #bdbdbd
  final Color separator;
}

/// pagination
@immutable
class OtbonPaginationTokens {
  const OtbonPaginationTokens({
    required this.item,
    required this.radius,
    required this.gap,
    required this.icon,
    required this.type,
    required this.color,
  });

  /// Seed 40
  final double item;
  /// Seed r2(8)
  final double radius;
  final double gap;
  /// Seed 16
  final double icon;
  /// 14. Seed t4 bold, 원티드 body2
  final TextStyle type;
  final OtbonPaginationColorTokens color;
}

/// color
@immutable
class OtbonPaginationColorTokens {
  const OtbonPaginationColorTokens({
    required this.fg,
    required this.fgSelected,
    required this.bgSelected,
    required this.fgDisabled,
  });

  final Color fg;
  final Color fgSelected;
  /// 원티드처럼 옅은 면 + 진한 글자. Seed는 검정 면
  final Color bgSelected;
  final Color fgDisabled;
}

/// stepper
@immutable
class OtbonStepperTokens {
  const OtbonStepperTokens({
    required this.indicator,
    required this.indicatorType,
    required this.check,
    required this.connector,
    required this.gap,
    required this.labelType,
    required this.titleType,
    required this.descriptionType,
    required this.color,
  });

  /// 원티드 20, 토스 아이콘형 22
  final double indicator;
  final TextStyle indicatorType;
  final double check;
  final double connector;
  /// 표시와 글자 사이
  final double gap;
  /// 가로. 토스 13/600
  final TextStyle labelType;
  /// 세로 단계 제목
  final TextStyle titleType;
  final TextStyle descriptionType;
  final OtbonStepperColorTokens color;
}

/// color
@immutable
class OtbonStepperColorTokens {
  const OtbonStepperColorTokens({
    required this.indicator,
    required this.indicatorFg,
    required this.indicatorActive,
    required this.indicatorActiveFg,
    required this.connector,
    required this.connectorDone,
    required this.label,
    required this.labelActive,
    required this.description,
  });

  final Color indicator;
  final Color indicatorFg;
  final Color indicatorActive;
  final Color indicatorActiveFg;
  final Color connector;
  final Color connectorDone;
  final Color label;
  final Color labelActive;
  final Color description;
}

/// tabs
@immutable
class OtbonTabsTokens {
  const OtbonTabsTokens({
    required this.height,
    required this.heightSm,
    required this.paddingX,
    required this.listPaddingX,
    required this.indicator,
    required this.type,
    required this.typeSm,
    required this.color,
  });

  /// md. Montage medium 48, 무신사 48, Seed medium 44
  final double height;
  /// sm. Seed small 40, Montage small 40, 오늘의집 40
  final double heightSm;
  /// 탭 하나의 좌우 여백(Montage 12, Seed 10)
  final double paddingX;
  /// scrollable 목록 양 끝. 첫 탭 글자가 화면 여백 16에 맞는다
  final double listPaddingX;
  final double indicator;
  /// md 16 굵게. 선택과 상관없이 굵게 두고 색으로 구분한다(Seed·Montage·오늘의집 모두)
  final TextStyle type;
  /// sm 14 굵게
  final TextStyle typeSm;
  final OtbonTabsColorTokens color;
}

/// color
@immutable
class OtbonTabsColorTokens {
  const OtbonTabsColorTokens({
    required this.fg,
    required this.fgSelected,
    required this.indicator,
    required this.border,
  });

  final Color fg;
  final Color fgSelected;
  /// 선택 표시줄. 글자와 같은 진한 색(Seed·Montage 검정)
  final Color indicator;
  final Color border;
}

/// tab-bar
@immutable
class OtbonTabBarTokens {
  const OtbonTabBarTokens({
    required this.height,
    required this.icon,
    required this.gap,
    required this.labelType,
    required this.color,
  });

  /// 기기 안전 영역(홈 표시줄)은 따로 더한다
  final double height;
  final double icon;
  final double gap;
  final TextStyle labelType;
  final OtbonTabBarColorTokens color;
}

/// color
@immutable
class OtbonTabBarColorTokens {
  const OtbonTabBarColorTokens({
    required this.bg,
    required this.border,
    required this.fg,
    required this.fgSelected,
  });

  final Color bg;
  final Color border;
  final Color fg;
  final Color fgSelected;
}

/// top-bar
@immutable
class OtbonTopBarTokens {
  const OtbonTopBarTokens({
    required this.height,
    required this.heightDesktop,
    required this.paddingX,
    required this.titleType,
    required this.largeTitleType,
    required this.color,
  });

  final double height;
  /// layout.breakpoint.lg 이상: 머리글(Header). 실측 60~73
  final double heightDesktop;
  /// 양 끝 IconButton(lg 48)이 터치 영역을 갖도록 작게
  final double paddingX;
  /// 18 굵게. Seed 18/24 700, Montage 17/24 굵게(component-metrics 15절)
  final TextStyle titleType;
  final TextStyle largeTitleType;
  final OtbonTopBarColorTokens color;
}

/// color
@immutable
class OtbonTopBarColorTokens {
  const OtbonTopBarColorTokens({
    required this.bg,
    required this.fg,
    required this.border,
  });

  final Color bg;
  final Color fg;
  final Color border;
}

/// quantity-picker
@immutable
class OtbonQuantityPickerTokens {
  const OtbonQuantityPickerTokens({
    required this.size,
    required this.valueMinWidth,
    required this.valuePaddingX,
    required this.color,
  });

  final OtbonQuantityPickerSizeTokens size;
  /// 세 자리까지 흔들리지 않게
  final double valueMinWidth;
  /// Seed 8의 절반: 버튼이 이미 여백을 갖는다
  final double valuePaddingX;
  final OtbonQuantityPickerColorTokens color;
}

/// color
@immutable
class OtbonQuantityPickerColorTokens {
  const OtbonQuantityPickerColorTokens({
    required this.bg,
    required this.border,
    required this.borderInvalid,
    required this.value,
    required this.icon,
    required this.disabled,
  });

  final Color bg;
  /// Seed stroke.neutral-weak 1px, TextField와 같다
  final Color border;
  final Color borderInvalid;
  final Color value;
  final Color icon;
  final Color disabled;
}

/// size
@immutable
class OtbonQuantityPickerSizeTokens {
  const OtbonQuantityPickerSizeTokens({
    required this.sm,
    required this.md,
    required this.lg,
  });

  final OtbonQuantityPickerSizeValueTokens sm;
  final OtbonQuantityPickerSizeValueTokens md;
  final OtbonQuantityPickerSizeValueTokens lg;
}

/// sm
@immutable
class OtbonQuantityPickerSizeValueTokens {
  const OtbonQuantityPickerSizeValueTokens({
    required this.height,
    required this.radius,
    required this.icon,
    required this.valueType,
  });

  final double height;
  final double radius;
  final double icon;
  final TextStyle valueType;
}

/// time-picker
@immutable
class OtbonTimePickerTokens {
  const OtbonTimePickerTokens({
    required this.itemHeight,
    required this.columnWidth,
    required this.gap,
    required this.itemRadius,
    required this.itemType,
    required this.color,
  });

  /// Seed time-picker 44
  final double itemHeight;
  /// 원티드 TimeView 열 60
  final double columnWidth;
  /// 원티드 좌우 8
  final double gap;
  /// Seed r2 8, 원티드 8
  final double itemRadius;
  /// 달력 날짜와 같다
  final TextStyle itemType;
  final OtbonTimePickerColorTokens color;
}

/// color
@immutable
class OtbonTimePickerColorTokens {
  const OtbonTimePickerColorTokens({
    required this.item,
    required this.itemDisabled,
    required this.selectedBg,
    required this.selectedFg,
  });

  final Color item;
  final Color itemDisabled;
  /// Seed 선택 띠 bg.neutral-weak(옅은 회색)
  final Color selectedBg;
  final Color selectedFg;
}

/// calendar
@immutable
class OtbonCalendarTokens {
  const OtbonCalendarTokens({
    required this.cell,
    required this.day,
    required this.padding,
    required this.headerHeight,
    required this.weekdayHeight,
    required this.titleType,
    required this.weekdayType,
    required this.dayType,
    required this.color,
  });

  /// Seed 48, 원티드 36
  final double cell;
  /// 날짜 원(Seed 42)
  final double day;
  /// 원티드 12
  final double padding;
  /// Seed 48
  final double headerHeight;
  final double weekdayHeight;
  /// Seed t5 bold
  final TextStyle titleType;
  final TextStyle weekdayType;
  /// Seed t5 medium, 원티드 label2 medium
  final TextStyle dayType;
  final OtbonCalendarColorTokens color;
}

/// color
@immutable
class OtbonCalendarColorTokens {
  const OtbonCalendarColorTokens({
    required this.title,
    required this.weekday,
    required this.day,
    required this.dayOutside,
    required this.today,
    required this.selectedBg,
    required this.selectedFg,
  });

  final Color title;
  final Color weekday;
  final Color day;
  final Color dayOutside;
  /// 원티드: 오늘은 브랜드 글자
  final Color today;
  final Color selectedBg;
  final Color selectedFg;
}

/// otp
@immutable
class OtbonOtpTokens {
  const OtbonOtpTokens({
    required this.cellWidth,
    required this.cellHeight,
    required this.radius,
    required this.gap,
    required this.valueType,
    required this.color,
  });

  final double cellWidth;
  /// Seed large 52보다 조금 크게: 숫자 한 자를 크게 보인다
  final double cellHeight;
  final double radius;
  final double gap;
  final TextStyle valueType;
  final OtbonOtpColorTokens color;
}

/// color
@immutable
class OtbonOtpColorTokens {
  const OtbonOtpColorTokens({
    required this.bg,
    required this.fg,
    required this.border,
    required this.borderFocus,
    required this.borderError,
    required this.caret,
  });

  final Color bg;
  final Color fg;
  final Color border;
  final Color borderFocus;
  final Color borderError;
  final Color caret;
}

/// search-field
@immutable
class OtbonSearchFieldTokens {
  const OtbonSearchFieldTokens({
    required this.height,
    required this.radius,
    required this.paddingX,
    required this.gap,
    required this.icon,
    required this.bg,
    required this.iconColor,
    required this.valueType,
  });

  /// 토스 44, Seed 44, 원티드 40·48
  final double height;
  /// 토스·원티드 12, Seed 10. TextField search와 같게 둔다
  final double radius;
  /// 토스 10, 원티드 8+4, Seed 16
  final double paddingX;
  final double gap;
  /// 원티드 18~20, Seed 20, 토스 24
  final double icon;
  /// 토스 남색 5%, 원티드·Seed 연한 회색 면
  final Color bg;
  /// 토스 회색 600
  final Color iconColor;
  /// 토스 16
  final TextStyle valueType;
}

/// input
@immutable
class OtbonInputTokens {
  const OtbonInputTokens({
    required this.radius,
    required this.base,
    required this.disabled,
    required this.size,
    required this.paddingX,
    required this.label,
    required this.description,
    required this.icon,
    required this.textarea,
    required this.search,
    required this.valueType,
  });

  final double radius;
  final OtbonInputBaseTokens base;
  final OtbonInputDisabledTokens disabled;
  final OtbonInputSizeTokens size;
  final double paddingX;
  final OtbonInputLabelTokens label;
  final OtbonInputDescriptionTokens description;
  final double icon;
  final OtbonInputTextareaTokens textarea;
  final OtbonInputSearchTokens search;
  /// 입력 글자 16px. 웹 iOS Safari는 16px 미만 입력창에 포커스하면 화면을 확대한다
  final TextStyle valueType;
}

/// search
@immutable
class OtbonInputSearchTokens {
  const OtbonInputSearchTokens({
    required this.bg,
    required this.bgFocus,
    required this.radius,
  });

  final Color bg;
  final Color bgFocus;
  final double radius;
}

/// textarea
@immutable
class OtbonInputTextareaTokens {
  const OtbonInputTextareaTokens({
    required this.minHeight,
    required this.paddingY,
  });

  final double minHeight;
  final double paddingY;
}

/// description
@immutable
class OtbonInputDescriptionTokens {
  const OtbonInputDescriptionTokens({
    required this.type,
    required this.fg,
    required this.fgError,
    required this.gap,
  });

  /// 13. 토스 13
  final TextStyle type;
  final Color fg;
  final Color fgError;
  /// 입력창-도움말 간격
  final double gap;
}

/// label
@immutable
class OtbonInputLabelTokens {
  const OtbonInputLabelTokens({
    required this.type,
    required this.fg,
    required this.gap,
  });

  /// 14 medium. 토스 13, 원티드(Montage) 14, Seed 16
  final TextStyle type;
  final Color fg;
  final double gap;
}

/// size
@immutable
class OtbonInputSizeTokens {
  const OtbonInputSizeTokens({
    required this.md,
    required this.lg,
  });

  final OtbonInputSizeMdTokens md;
  final OtbonInputSizeLgTokens lg;
}

/// lg
@immutable
class OtbonInputSizeLgTokens {
  const OtbonInputSizeLgTokens({
    required this.height,
    required this.radius,
    required this.paddingX,
  });

  final double height;
  final double radius;
  final double paddingX;
}

/// md
@immutable
class OtbonInputSizeMdTokens {
  const OtbonInputSizeMdTokens({
    required this.height,
    required this.radius,
  });

  final double height;
  final double radius;
}

/// disabled
@immutable
class OtbonInputDisabledTokens {
  const OtbonInputDisabledTokens({
    required this.bg,
    required this.fg,
    required this.border,
  });

  final Color bg;
  final Color fg;
  final Color border;
}

/// default
@immutable
class OtbonInputBaseTokens {
  const OtbonInputBaseTokens({
    required this.bg,
    required this.fg,
    required this.placeholder,
    required this.border,
    required this.borderHover,
    required this.borderFocus,
    required this.borderError,
  });

  final Color bg;
  final Color fg;
  final Color placeholder;
  /// Seed·Montage·인프런처럼 연한 테두리. 라벨이 입력창을 알려 주므로 테두리 대비 3:1은 요구하지 않는다(component-metrics 10절)
  final Color border;
  final Color borderHover;
  final Color borderFocus;
  final Color borderError;
}

/// icon-button
@immutable
class OtbonIconButtonTokens {
  const OtbonIconButtonTokens({
    required this.radius,
    required this.size,
  });

  final double radius;
  final OtbonIconButtonSizeTokens size;
}

/// size
@immutable
class OtbonIconButtonSizeTokens {
  const OtbonIconButtonSizeTokens({
    required this.sm,
    required this.md,
    required this.lg,
    required this.xl,
  });

  final OtbonIconButtonSizeValueTokens sm;
  final OtbonIconButtonSizeValueTokens md;
  final OtbonIconButtonSizeValueTokens lg;
  final OtbonIconButtonSizeValueTokens xl;
}

/// sm
@immutable
class OtbonIconButtonSizeValueTokens {
  const OtbonIconButtonSizeValueTokens({
    required this.box,
    required this.icon,
  });

  final double box;
  final double icon;
}

/// progress-bar
@immutable
class OtbonProgressBarTokens {
  const OtbonProgressBarTokens({
    required this.size,
    required this.labelType,
    required this.color,
    required this.duration,
  });

  final OtbonProgressBarSizeTokens size;
  final TextStyle labelType;
  final OtbonProgressBarColorTokens color;
  /// 토스 500ms, 원티드 200ms
  final Duration duration;
}

/// color
@immutable
class OtbonProgressBarColorTokens {
  const OtbonProgressBarColorTokens({
    required this.track,
    required this.fill,
    required this.label,
  });

  /// 토스 회색 200
  final Color track;
  /// 작은 표시는 바탕 대비가 보장되는 브랜드 단계(스펙 README)
  final Color fill;
  final Color label;
}

/// size
@immutable
class OtbonProgressBarSizeTokens {
  const OtbonProgressBarSizeTokens({
    required this.sm,
    required this.md,
    required this.lg,
  });

  /// 토스 light 2, 원티드 2
  final double sm;
  /// 토스 normal 5를 4px 격자에 맞춤
  final double md;
  /// 토스 bold 8
  final double lg;
}

/// banner
@immutable
class OtbonBannerTokens {
  const OtbonBannerTokens({
    required this.radius,
    required this.padding,
    required this.gap,
    required this.icon,
    required this.titleType,
    required this.descriptionType,
    required this.color,
  });

  /// 원티드 12, Seed 10. Toast와 같은 단계
  final double radius;
  /// 원티드 12, Seed 14
  final double padding;
  /// 아이콘과 글 사이. Seed 12
  final double gap;
  final double icon;
  /// 원티드 15 medium
  final TextStyle titleType;
  /// 원티드 14 회색
  final TextStyle descriptionType;
  final OtbonBannerColorTokens color;
}

/// color
@immutable
class OtbonBannerColorTokens {
  const OtbonBannerColorTokens({
    required this.title,
    required this.description,
    required this.neutral,
    required this.info,
    required this.success,
    required this.warning,
    required this.danger,
  });

  final Color title;
  final Color description;
  final OtbonBannerColorValueTokens neutral;
  final OtbonBannerColorValueTokens info;
  final OtbonBannerColorValueTokens success;
  final OtbonBannerColorValueTokens warning;
  final OtbonBannerColorValueTokens danger;
}

/// neutral
@immutable
class OtbonBannerColorValueTokens {
  const OtbonBannerColorValueTokens({
    required this.bg,
    required this.icon,
  });

  final Color bg;
  final Color icon;
}

/// empty-state
@immutable
class OtbonEmptyStateTokens {
  const OtbonEmptyStateTokens({
    required this.icon,
    required this.gap,
    required this.paddingY,
    required this.maxWidth,
    required this.titleType,
    required this.bodyType,
    required this.color,
  });

  final double icon;
  final double gap;
  final double paddingY;
  final double maxWidth;
  final TextStyle titleType;
  final TextStyle bodyType;
  final OtbonEmptyStateColorTokens color;
}

/// color
@immutable
class OtbonEmptyStateColorTokens {
  const OtbonEmptyStateColorTokens({
    required this.icon,
    required this.title,
    required this.body,
  });

  final Color icon;
  final Color title;
  final Color body;
}

/// spinner
@immutable
class OtbonSpinnerTokens {
  const OtbonSpinnerTokens({
    required this.size,
    required this.duration,
    required this.delay,
    required this.color,
  });

  final OtbonSpinnerSizeTokens size;
  final Duration duration;
  /// 이보다 빨리 끝나면 보이지 않는다
  final Duration delay;
  final OtbonSpinnerColorTokens color;
}

/// color
@immutable
class OtbonSpinnerColorTokens {
  const OtbonSpinnerColorTokens({
    required this.base,
    required this.track,
  });

  final Color base;
  final Color track;
}

/// size
@immutable
class OtbonSpinnerSizeTokens {
  const OtbonSpinnerSizeTokens({
    required this.sm,
    required this.md,
    required this.lg,
  });

  final double sm;
  final double md;
  final double lg;
}

/// skeleton
@immutable
class OtbonSkeletonTokens {
  const OtbonSkeletonTokens({
    required this.radius,
    required this.duration,
    required this.color,
  });

  final double radius;
  final Duration duration;
  final OtbonSkeletonColorTokens color;
}

/// color
@immutable
class OtbonSkeletonColorTokens {
  const OtbonSkeletonColorTokens({
    required this.bg,
    required this.highlight,
  });

  final Color bg;
  final Color highlight;
}

/// dialog
@immutable
class OtbonDialogTokens {
  const OtbonDialogTokens({
    required this.radius,
    required this.padding,
    required this.gap,
    required this.actionsGap,
    required this.maxWidth,
    required this.maxWidthLg,
    required this.margin,
    required this.titleType,
    required this.bodyType,
    required this.elevation,
    required this.color,
  });

  final double radius;
  final double padding;
  final double gap;
  final double actionsGap;
  /// 확인·경고 창. Seed alert 272, Montage alert 320(component-metrics 13절)
  final double maxWidth;
  final double maxWidthLg;
  /// 화면 가장자리와 최소 거리
  final double margin;
  final TextStyle titleType;
  final TextStyle bodyType;
  final List<BoxShadow> elevation;
  final OtbonDialogColorTokens color;
}

/// color
@immutable
class OtbonDialogColorTokens {
  const OtbonDialogColorTokens({
    required this.bg,
    required this.title,
    required this.body,
    required this.overlay,
  });

  final Color bg;
  final Color title;
  final Color body;
  final Color overlay;
}

/// toast
@immutable
class OtbonToastTokens {
  const OtbonToastTokens({
    required this.radius,
    required this.paddingX,
    required this.paddingY,
    required this.gap,
    required this.maxWidth,
    required this.offset,
    required this.type,
    required this.elevation,
    required this.duration,
    required this.durationAction,
    required this.color,
  });

  /// 원티드 12, Seed 8. 토스(알약)는 따르지 않는다
  final double radius;
  final double paddingX;
  final double paddingY;
  final double gap;
  final double maxWidth;
  /// 화면 가장자리·TabBar에서 띄우는 거리
  final double offset;
  /// 15 medium. 토스·원티드 15 굵게
  final TextStyle type;
  final List<BoxShadow> elevation;
  /// 행동 버튼이 없을 때 보이는 시간. 버튼이 있으면 6000
  final Duration duration;
  final Duration durationAction;
  final OtbonToastColorTokens color;
}

/// color
@immutable
class OtbonToastColorTokens {
  const OtbonToastColorTokens({
    required this.bg,
    required this.fg,
  });

  final Color bg;
  final Color fg;
}

/// file-upload
@immutable
class OtbonFileUploadTokens {
  const OtbonFileUploadTokens({
    required this.tile,
    required this.radius,
    required this.gap,
    required this.icon,
    required this.countType,
    required this.remove,
    required this.rowHeight,
    required this.rowPaddingX,
    required this.thumb,
    required this.thumbRadius,
    required this.nameType,
    required this.metaType,
    required this.dropzoneHeight,
    required this.dropzoneType,
    required this.color,
  });

  /// Seed attachment 80
  final double tile;
  /// Seed r3(12)
  final double radius;
  /// Seed 8
  final double gap;
  /// Seed 24
  final double icon;
  /// Seed t2
  final TextStyle countType;
  /// 사진 칸 위 ✕(Seed 24)
  final double remove;
  /// 파일 줄
  final double rowHeight;
  final double rowPaddingX;
  final double thumb;
  final double thumbRadius;
  final TextStyle nameType;
  final TextStyle metaType;
  /// Seed 120보다 낮게(웹)
  final double dropzoneHeight;
  final TextStyle dropzoneType;
  final OtbonFileUploadColorTokens color;
}

/// color
@immutable
class OtbonFileUploadColorTokens {
  const OtbonFileUploadColorTokens({
    required this.border,
    required this.borderDragging,
    required this.bgDragging,
    required this.icon,
    required this.count,
    required this.name,
    required this.meta,
    required this.thumbBg,
    required this.removeBg,
    required this.removeFg,
    required this.error,
  });

  final Color border;
  final Color borderDragging;
  final Color bgDragging;
  final Color icon;
  final Color count;
  final Color name;
  final Color meta;
  final Color thumbBg;
  /// 사진 위 ✕ 바탕
  final Color removeBg;
  final Color removeFg;
  final Color error;
}

/// table
@immutable
class OtbonTableTokens {
  const OtbonTableTokens({
    required this.radius,
    required this.paddingX,
    required this.headPaddingY,
    required this.headHeight,
    required this.cellPaddingY,
    required this.headType,
    required this.cellType,
    required this.sortIcon,
    required this.color,
  });

  /// 원티드 12
  final double radius;
  /// 원티드 20
  final double paddingX;
  /// 원티드 8
  final double headPaddingY;
  /// 원티드 44
  final double headHeight;
  /// 원티드 16보다 촘촘하게
  final double cellPaddingY;
  /// 원티드 label2 bold
  final TextStyle headType;
  /// 원티드 body1, 토스 TableRow 16
  final TextStyle cellType;
  final double sortIcon;
  final OtbonTableColorTokens color;
}

/// color
@immutable
class OtbonTableColorTokens {
  const OtbonTableColorTokens({
    required this.head,
    required this.cell,
    required this.border,
    required this.divider,
    required this.rowSelected,
    required this.bg,
  });

  final Color head;
  final Color cell;
  /// 바깥 테두리
  final Color border;
  /// 줄 사이
  final Color divider;
  final Color rowSelected;
  final Color bg;
}

/// timeline
@immutable
class OtbonTimelineTokens {
  const OtbonTimelineTokens({
    required this.dot,
    required this.line,
    required this.gap,
    required this.itemGap,
    required this.titleType,
    required this.descriptionType,
    required this.timeType,
    required this.color,
  });

  final double dot;
  /// 토스 Stepper 선 2
  final double line;
  /// 점과 글자 사이
  final double gap;
  /// 항목 사이
  final double itemGap;
  final TextStyle titleType;
  final TextStyle descriptionType;
  final TextStyle timeType;
  final OtbonTimelineColorTokens color;
}

/// color
@immutable
class OtbonTimelineColorTokens {
  const OtbonTimelineColorTokens({
    required this.dot,
    required this.dotActive,
    required this.line,
    required this.title,
    required this.titlePast,
    required this.description,
    required this.time,
  });

  final Color dot;
  final Color dotActive;
  final Color line;
  final Color title;
  final Color titlePast;
  final Color description;
  final Color time;
}

/// carousel
@immutable
class OtbonCarouselTokens {
  const OtbonCarouselTokens({
    required this.radius,
    required this.gap,
    required this.peek,
    required this.dot,
    required this.dotActive,
    required this.dotGap,
    required this.counterPaddingX,
    required this.counterPaddingY,
    required this.counterType,
    required this.arrow,
    required this.arrowElevation,
    required this.duration,
    required this.color,
  });

  final double radius;
  /// 슬라이드 사이
  final double gap;
  /// 다음 슬라이드가 보이는 폭(여러 장 보기)
  final double peek;
  /// 원티드 small 8·medium 10보다 작게: 사진 위에서 덜 가린다
  final double dot;
  /// 지금 장은 길쭉한 알약
  final double dotActive;
  final double dotGap;
  /// 오늘의집 8
  final double counterPaddingX;
  final double counterPaddingY;
  /// 오늘의집 12
  final TextStyle counterType;
  /// 오늘의집 48 흰 원 + 그림자
  final double arrow;
  final List<BoxShadow> arrowElevation;
  final Duration duration;
  final OtbonCarouselColorTokens color;
}

/// color
@immutable
class OtbonCarouselColorTokens {
  const OtbonCarouselColorTokens({
    required this.dot,
    required this.dotActive,
    required this.dotOnMedia,
    required this.dotActiveOnMedia,
    required this.counterBg,
    required this.counterFg,
    required this.arrowBg,
    required this.arrowFg,
  });

  final Color dot;
  final Color dotActive;
  /// 사진 위 점(원티드 흰색 52%)
  final Color dotOnMedia;
  final Color dotActiveOnMedia;
  /// 오늘의집 검정 40%
  final Color counterBg;
  final Color counterFg;
  final Color arrowBg;
  final Color arrowFg;
}

/// accordion
@immutable
class OtbonAccordionTokens {
  const OtbonAccordionTokens({
    required this.paddingX,
    required this.paddingY,
    required this.gap,
    required this.icon,
    required this.titleType,
    required this.descriptionType,
    required this.contentType,
    required this.separatedGap,
    required this.separatedRadius,
    required this.duration,
    required this.color,
  });

  /// 토스 24(왼쪽), Seed 화면 여백
  final double paddingX;
  /// 토스·Seed medium 16 → 한 줄 56
  final double paddingY;
  final double gap;
  /// 펼침 화살표. Seed 20, 토스 24
  final double icon;
  /// 16 medium. Seed t5 medium, 토스 17/500
  final TextStyle titleType;
  final TextStyle descriptionType;
  /// 토스 15/22.5
  final TextStyle contentType;
  /// Seed separated medium 12
  final double separatedGap;
  final double separatedRadius;
  /// Seed d6, 원티드 0.3s
  final Duration duration;
  final OtbonAccordionColorTokens color;
}

/// color
@immutable
class OtbonAccordionColorTokens {
  const OtbonAccordionColorTokens({
    required this.title,
    required this.description,
    required this.content,
    required this.icon,
    required this.divider,
    required this.border,
  });

  final Color title;
  final Color description;
  final Color content;
  final Color icon;
  final Color divider;
  /// separated 테두리(Seed stroke neutral-weak)
  final Color border;
}

/// rating
@immutable
class OtbonRatingTokens {
  const OtbonRatingTokens({
    required this.size,
    required this.valueType,
    required this.countType,
    required this.color,
  });

  final OtbonRatingSizeTokens size;
  final TextStyle valueType;
  final TextStyle countType;
  final OtbonRatingColorTokens color;
}

/// color
@immutable
class OtbonRatingColorTokens {
  const OtbonRatingColorTokens({
    required this.fill,
    required this.empty,
    required this.value,
    required this.count,
  });

  /// 별 노랑. 토스 yellow400(#FFD158)보다 진한 옷본 yellow.400
  final Color fill;
  final Color empty;
  final Color value;
  final Color count;
}

/// size
@immutable
class OtbonRatingSizeTokens {
  const OtbonRatingSizeTokens({
    required this.sm,
    required this.md,
    required this.lg,
  });

  final OtbonRatingSizeValueTokens sm;
  final OtbonRatingSizeValueTokens md;
  final OtbonRatingSizeValueTokens lg;
}

/// sm
@immutable
class OtbonRatingSizeValueTokens {
  const OtbonRatingSizeValueTokens({
    required this.icon,
    required this.gap,
  });

  final double icon;
  final double gap;
}

/// divider
@immutable
class OtbonDividerTokens {
  const OtbonDividerTokens({
    required this.width,
    required this.thick,
    required this.color,
  });

  final double width;
  final double thick;
  final OtbonDividerColorTokens color;
}

/// color
@immutable
class OtbonDividerColorTokens {
  const OtbonDividerColorTokens({
    required this.base,
    required this.thick,
  });

  final Color base;
  final Color thick;
}

/// list-item
@immutable
class OtbonListItemTokens {
  const OtbonListItemTokens({
    required this.minHeight,
    required this.minHeightCompact,
    required this.paddingX,
    required this.paddingY,
    required this.gap,
    required this.titleType,
    required this.descriptionType,
    required this.color,
  });

  final double minHeight;
  final double minHeightCompact;
  /// 화면 가장자리 여백과 같게(Seed list-item = global-gutter)
  final double paddingX;
  final double paddingY;
  final double gap;
  final TextStyle titleType;
  final TextStyle descriptionType;
  final OtbonListItemColorTokens color;
}

/// color
@immutable
class OtbonListItemColorTokens {
  const OtbonListItemColorTokens({
    required this.title,
    required this.description,
    required this.bgSelected,
  });

  final Color title;
  final Color description;
  final Color bgSelected;
}

/// card
@immutable
class OtbonCardTokens {
  const OtbonCardTokens({
    required this.radius,
    required this.padding,
    required this.gap,
    required this.color,
    required this.elevation,
    required this.mediaRadius,
  });

  final double radius;
  final double padding;
  final double gap;
  final OtbonCardColorTokens color;
  final List<BoxShadow> elevation;
  /// 카드·목록 이미지 모서리
  final double mediaRadius;
}

/// color
@immutable
class OtbonCardColorTokens {
  const OtbonCardColorTokens({
    required this.bg,
    required this.border,
  });

  final Color bg;
  final Color border;
}

/// avatar
@immutable
class OtbonAvatarTokens {
  const OtbonAvatarTokens({
    required this.size,
    required this.radius,
    required this.color,
  });

  final OtbonAvatarSizeTokens size;
  final double radius;
  final OtbonAvatarColorTokens color;
}

/// color
@immutable
class OtbonAvatarColorTokens {
  const OtbonAvatarColorTokens({
    required this.bg,
    required this.fg,
    required this.border,
    required this.ring,
  });

  final Color bg;
  final Color fg;
  final Color border;
  final Color ring;
}

/// size
@immutable
class OtbonAvatarSizeTokens {
  const OtbonAvatarSizeTokens({
    required this.xs,
    required this.sm,
    required this.md,
    required this.lg,
    required this.xl,
  });

  final double xs;
  final double sm;
  final double md;
  final double lg;
  final double xl;
}

/// tag
@immutable
class OtbonTagTokens {
  const OtbonTagTokens({
    required this.height,
    required this.paddingX,
    required this.gap,
    required this.radius,
    required this.type,
    required this.icon,
    required this.color,
  });

  final double height;
  final double paddingX;
  final double gap;
  final double radius;
  final TextStyle type;
  final double icon;
  final OtbonTagColorTokens color;
}

/// color
@immutable
class OtbonTagColorTokens {
  const OtbonTagColorTokens({
    required this.bg,
    required this.border,
    required this.fg,
    required this.bgSelected,
    required this.fgSelected,
    required this.fgDisabled,
  });

  /// 테두리 대신 연한 면(docs/research/component-metrics.md 3)
  final Color bg;
  final Color border;
  final Color fg;
  final Color bgSelected;
  final Color fgSelected;
  final Color fgDisabled;
}

/// badge
@immutable
class OtbonBadgeTokens {
  const OtbonBadgeTokens({
    required this.height,
    required this.paddingX,
    required this.radius,
    required this.type,
    required this.fontWeight,
    required this.dot,
    required this.count,
    required this.neutral,
    required this.accent,
  });

  final double height;
  /// Seed medium·컬리 6(component-metrics 11절)
  final double paddingX;
  /// 오늘의집·무신사 4(component-metrics 11절). 토스의 알약 모양은 따르지 않는다
  final double radius;
  final TextStyle type;
  /// 라벨도 굵게(토스 700)
  final FontWeight fontWeight;
  final double dot;
  final OtbonBadgeCountTokens count;
  final OtbonBadgeBgFgTokens neutral;
  final OtbonBadgeBgFgTokens accent;
}

/// neutral
@immutable
class OtbonBadgeBgFgTokens {
  const OtbonBadgeBgFgTokens({
    required this.bg,
    required this.fg,
  });

  final Color bg;
  final Color fg;
}

/// count
@immutable
class OtbonBadgeCountTokens {
  const OtbonBadgeCountTokens({
    required this.bg,
    required this.fg,
    required this.fontWeight,
  });

  final Color bg;
  final Color fg;
  /// 채운 배지는 굵게(Seed solid 700)
  final FontWeight fontWeight;
}

/// split-button
@immutable
class OtbonSplitButtonTokens {
  const OtbonSplitButtonTokens({
    required this.divider,
    required this.arrowWidth,
  });

  /// 두 칸 사이 틈
  final double divider;
  /// 오른쪽 ▾ 칸. sm은 size.control.sm
  final double arrowWidth;
}

/// fab
@immutable
class OtbonFabTokens {
  const OtbonFabTokens({
    required this.size,
    required this.icon,
    required this.extendedHeight,
    required this.extendedPaddingX,
    required this.extendedIcon,
    required this.extendedGap,
    required this.labelType,
    required this.offset,
    required this.elevation,
    required this.color,
  });

  /// Seed 56
  final double size;
  /// Seed 24
  final double icon;
  /// Seed extended 48
  final double extendedHeight;
  /// Seed 18
  final double extendedPaddingX;
  final double extendedIcon;
  final double extendedGap;
  /// 16 bold. Seed t5 bold
  final TextStyle labelType;
  /// 화면 끝에서
  final double offset;
  final List<BoxShadow> elevation;
  final OtbonFabColorTokens color;
}

/// color
@immutable
class OtbonFabColorTokens {
  const OtbonFabColorTokens({
    required this.bg,
    required this.bgPressed,
    required this.fg,
    required this.neutralBg,
    required this.neutralFg,
  });

  final Color bg;
  final Color bgPressed;
  final Color fg;
  /// Seed layerFloating: 브랜드 색이 화면에 이미 많을 때
  final Color neutralBg;
  final Color neutralFg;
}

/// button
@immutable
class OtbonButtonTokens {
  const OtbonButtonTokens({
    required this.radius,
    required this.primary,
    required this.secondary,
    required this.outline,
    required this.ghost,
    required this.neutral,
    required this.danger,
    required this.disabled,
    required this.size,
    required this.fontWeight,
  });

  /// 크기별 모서리는 button.size.(크기).radius. 이 값은 sm·md와 같다
  final double radius;
  final OtbonButtonPrimaryTokens primary;
  final OtbonButtonBgFgTokens secondary;
  final OtbonButtonOutlineTokens outline;
  final OtbonButtonGhostTokens ghost;
  final OtbonButtonBgFgTokens neutral;
  final OtbonButtonBgFgTokens danger;
  final OtbonButtonBgFgTokens disabled;
  final OtbonButtonSizeTokens size;
  /// 버튼 글자는 크기와 관계없이 굵게(ADR-0008: 브랜드 색 위 글자 가독성)
  final FontWeight fontWeight;
}

/// size
@immutable
class OtbonButtonSizeTokens {
  const OtbonButtonSizeTokens({
    required this.sm,
    required this.md,
    required this.lg,
    required this.xl,
  });

  final OtbonButtonSizeValueTokens sm;
  final OtbonButtonSizeValueTokens md;
  final OtbonButtonSizeValueTokens lg;
  final OtbonButtonSizeValueTokens xl;
}

/// sm
@immutable
class OtbonButtonSizeValueTokens {
  const OtbonButtonSizeValueTokens({
    required this.height,
    required this.paddingX,
    required this.type,
    required this.gap,
    required this.icon,
    required this.radius,
  });

  final double height;
  final double paddingX;
  final TextStyle type;
  final double gap;
  final double icon;
  final double radius;
}

/// ghost
@immutable
class OtbonButtonGhostTokens {
  const OtbonButtonGhostTokens({
    required this.fg,
  });

  final Color fg;
}

/// outline
@immutable
class OtbonButtonOutlineTokens {
  const OtbonButtonOutlineTokens({
    required this.bg,
    required this.fg,
    required this.border,
  });

  final Color bg;
  final Color fg;
  final Color border;
}

/// secondary
@immutable
class OtbonButtonBgFgTokens {
  const OtbonButtonBgFgTokens({
    required this.bg,
    required this.fg,
  });

  final Color bg;
  final Color fg;
}

/// primary
@immutable
class OtbonButtonPrimaryTokens {
  const OtbonButtonPrimaryTokens({
    required this.bg,
    required this.bgHover,
    required this.bgPressed,
    required this.fg,
  });

  final Color bg;
  final Color bgHover;
  final Color bgPressed;
  final Color fg;
}

/// elevation
@immutable
class OtbonElevationTokens {
  const OtbonElevationTokens({
    required this.v0,
    required this.v1,
    required this.v2,
    required this.v3,
  });

  final List<BoxShadow> v0;
  /// 가장자리 1px 고리 + 아래로 옅은 그림자. 위쪽 가장자리도 보이게 둘레 고리를 둔다(Montage 메뉴의 1px 테두리, 쏘카 카드의 둘레 번짐과 같은 역할)
  final List<BoxShadow> v1;
  final List<BoxShadow> v2;
  final List<BoxShadow> v3;
}

/// layout
@immutable
class OtbonLayoutTokens {
  const OtbonLayoutTokens({
    required this.breakpoint,
    required this.container,
    required this.margin,
    required this.gutter,
    required this.columns,
  });

  final OtbonLayoutBreakpointTokens breakpoint;
  final OtbonLayoutContainerTokens container;
  final OtbonLayoutMarginTokens margin;
  final OtbonLayoutGutterTokens gutter;
  final OtbonLayoutColumnsTokens columns;
}

/// columns
@immutable
class OtbonLayoutColumnsTokens {
  const OtbonLayoutColumnsTokens({
    required this.mobile,
    required this.tablet,
    required this.desktop,
  });

  final double mobile;
  final double tablet;
  final double desktop;
}

/// gutter
@immutable
class OtbonLayoutGutterTokens {
  const OtbonLayoutGutterTokens({
    required this.mobile,
    required this.desktop,
  });

  final double mobile;
  final double desktop;
}

/// margin
@immutable
class OtbonLayoutMarginTokens {
  const OtbonLayoutMarginTokens({
    required this.mobile,
    required this.tablet,
    required this.desktop,
  });

  /// 모바일 가장자리 여백. 토스·원티드 20, 뱅크샐러드 24, 오늘의집·Seed 16 (2026-12-10 실측)
  final double mobile;
  final double tablet;
  final double desktop;
}

/// container
@immutable
class OtbonLayoutContainerTokens {
  const OtbonLayoutContainerTokens({
    required this.base,
    required this.wide,
    required this.narrow,
  });

  final double base;
  final double wide;
  final double narrow;
}

/// breakpoint
@immutable
class OtbonLayoutBreakpointTokens {
  const OtbonLayoutBreakpointTokens({
    required this.sm,
    required this.md,
    required this.lg,
    required this.xl,
  });

  final double sm;
  final double md;
  final double lg;
  final double xl;
}

/// type
@immutable
class OtbonTypeTokens {
  const OtbonTypeTokens({
    required this.displayLg,
    required this.displayMd,
    required this.titleLg,
    required this.titleMd,
    required this.titleSm,
    required this.titleXs,
    required this.bodyLg,
    required this.bodyMd,
    required this.bodySm,
    required this.bodyXs,
    required this.bodyReading,
    required this.label2xl,
    required this.labelXl,
    required this.labelLg,
    required this.labelMd,
    required this.labelSm,
    required this.caption,
  });

  /// 데스크톱 페이지 큰 제목(소개·랜딩)
  final TextStyle displayLg;
  /// 데스크톱 페이지 제목
  final TextStyle displayMd;
  /// 화면 큰 제목(TopBar large)
  final TextStyle titleLg;
  /// TopBar·Dialog·BottomSheet 제목
  final TextStyle titleMd;
  /// 묶음 제목, 카드 제목, Tabs
  final TextStyle titleSm;
  /// 작은 굵은 글자(작은 탭). Seed tabs small 14/19 700
  final TextStyle titleXs;
  /// 목록 제목, 입력 글자, 강조 본문
  final TextStyle bodyLg;
  /// 기본 본문, 확인 창 설명
  final TextStyle bodyMd;
  /// 목록 설명, 보조 본문
  final TextStyle bodySm;
  /// 메타 정보(날짜·위치), 목록 설명
  final TextStyle bodyXs;
  /// 길게 읽는 본문(글 상세, 약관)
  final TextStyle bodyReading;
  /// 큰 버튼 글자. 토스 Button L·XL 17
  final TextStyle label2xl;
  /// 가장 큰 버튼(하단 고정)
  final TextStyle labelXl;
  /// 큰 버튼
  final TextStyle labelLg;
  /// 버튼, 칩, 입력 라벨
  final TextStyle labelMd;
  final TextStyle labelSm;
  /// 작은 메타, 배지
  final TextStyle caption;
}

/// motion
@immutable
class OtbonMotionTokens {
  const OtbonMotionTokens({
    required this.duration,
    required this.easing,
    required this.pressedScale,
  });

  final OtbonMotionDurationTokens duration;
  final OtbonMotionEasingTokens easing;
  /// 누르는 동안 버튼·칩이 작아지는 비율. 토스 0.96, Seed 2px 줄임(40px 버튼 0.95), 원티드는 줄이지 않음. 토스보다 한 단계 약하게
  final double pressedScale;
}

/// easing
@immutable
class OtbonMotionEasingTokens {
  const OtbonMotionEasingTokens({
    required this.standard,
    required this.enter,
    required this.exit,
  });

  final Cubic standard;
  final Cubic enter;
  final Cubic exit;
}

/// duration
@immutable
class OtbonMotionDurationTokens {
  const OtbonMotionDurationTokens({
    required this.fast,
    required this.normal,
    required this.slow,
  });

  final Duration fast;
  final Duration normal;
  final Duration slow;
}

/// z
@immutable
class OtbonZTokens {
  const OtbonZTokens({
    required this.dropdown,
    required this.sticky,
    required this.overlay,
    required this.modal,
    required this.toast,
  });

  final double dropdown;
  final double sticky;
  final double overlay;
  final double modal;
  final double toast;
}

/// focus-ring
@immutable
class OtbonFocusRingTokens {
  const OtbonFocusRingTokens({
    required this.width,
    required this.offset,
  });

  final double width;
  final double offset;
}

/// space
@immutable
class OtbonSpaceTokens {
  const OtbonSpaceTokens({
    required this.v2xs,
    required this.xs,
    required this.sm,
    required this.md,
    required this.lg,
    required this.xl,
    required this.v2xl,
    required this.v3xl,
  });

  final double v2xs;
  final double xs;
  final double sm;
  final double md;
  final double lg;
  final double xl;
  final double v2xl;
  final double v3xl;
}

/// size
@immutable
class OtbonSizeTokens {
  const OtbonSizeTokens({
    required this.control,
    required this.icon,
    required this.touchMin,
  });

  final OtbonSizeControlTokens control;
  final OtbonSizeIconTokens icon;
  /// 앱에서 누를 수 있는 요소의 최소 크기
  final double touchMin;
}

/// icon
@immutable
class OtbonSizeIconTokens {
  const OtbonSizeIconTokens({
    required this.sm,
    required this.md,
    required this.lg,
  });

  final double sm;
  final double md;
  final double lg;
}

/// control
@immutable
class OtbonSizeControlTokens {
  const OtbonSizeControlTokens({
    required this.sm,
    required this.md,
    required this.lg,
    required this.xl,
  });

  final double sm;
  final double md;
  final double lg;
  final double xl;
}

/// font
@immutable
class OtbonFontTokens {
  const OtbonFontTokens({
    required this.family,
  });

  final OtbonFontFamilyTokens family;
}

/// family
@immutable
class OtbonFontFamilyTokens {
  const OtbonFontFamilyTokens({
    required this.sans,
    required this.mono,
  });

  final String sans;
  final String mono;
}

/// letter-spacing
@immutable
class OtbonLetterSpacingTokens {
  const OtbonLetterSpacingTokens({
    required this.v0,
    required this.tight2xs,
    required this.tightXs,
    required this.tightSm,
    required this.tightMd,
    required this.tightLg,
    required this.tightXl,
  });

  final double v0;
  final double tight2xs;
  final double tightXs;
  final double tightSm;
  final double tightMd;
  final double tightLg;
  final double tightXl;
}

/// font-weight
@immutable
class OtbonFontWeightTokens {
  const OtbonFontWeightTokens({
    required this.regular,
    required this.medium,
    required this.semibold,
    required this.bold,
  });

  final FontWeight regular;
  final FontWeight medium;
  final FontWeight semibold;
  final FontWeight bold;
}

/// line-height
@immutable
class OtbonLineHeightTokens {
  const OtbonLineHeightTokens({
    required this.tight,
    required this.snug,
    required this.normal,
    required this.relaxed,
  });

  final double tight;
  final double snug;
  final double normal;
  final double relaxed;
}

/// font-size
@immutable
class OtbonFontSizeTokens {
  const OtbonFontSizeTokens({
    required this.v12,
    required this.v13,
    required this.v14,
    required this.v15,
    required this.v16,
    required this.v17,
    required this.v18,
    required this.v20,
    required this.v22,
    required this.v24,
    required this.v28,
    required this.v32,
    required this.v40,
    required this.v48,
  });

  final double v12;
  final double v13;
  final double v14;
  final double v15;
  final double v16;
  final double v17;
  final double v18;
  final double v20;
  final double v22;
  final double v24;
  final double v28;
  final double v32;
  final double v40;
  final double v48;
}

/// opacity
@immutable
class OtbonOpacityTokens {
  const OtbonOpacityTokens({
    required this.v40,
    required this.v50,
    required this.v64,
    required this.disabled,
    required this.overlay,
  });

  final double v40;
  final double v50;
  final double v64;
  final double disabled;
  final double overlay;
}

/// easing
@immutable
class OtbonEasingTokens {
  const OtbonEasingTokens({
    required this.standard,
    required this.enter,
    required this.exit,
  });

  /// 대부분의 상태 변화
  final Cubic standard;
  /// 나타날 때 (감속)
  final Cubic enter;
  /// 사라질 때 (가속)
  final Cubic exit;
}

/// duration
@immutable
class OtbonDurationTokens {
  const OtbonDurationTokens({
    required this.v100,
    required this.v200,
    required this.v300,
    required this.v400,
  });

  final Duration v100;
  final Duration v200;
  final Duration v300;
  final Duration v400;
}

/// border-width
@immutable
class OtbonBorderWidthTokens {
  const OtbonBorderWidthTokens({
    required this.v1,
    required this.v2,
    required this.base,
    required this.strong,
  });

  final double v1;
  final double v2;
  final double base;
  final double strong;
}

/// radius
@immutable
class OtbonRadiusTokens {
  const OtbonRadiusTokens({
    required this.v0,
    required this.v2,
    required this.v4,
    required this.v8,
    required this.v10,
    required this.v12,
    required this.v14,
    required this.v16,
    required this.v20,
    required this.v24,
    required this.v28,
    required this.v32,
    required this.full,
    required this.control,
    required this.controlLg,
    required this.controlXl,
    required this.thumbnail,
    required this.card,
    required this.sheet,
    required this.sheetBottom,
  });

  final double v0;
  final double v2;
  final double v4;
  final double v8;
  final double v10;
  final double v12;
  final double v14;
  final double v16;
  final double v20;
  final double v24;
  final double v28;
  final double v32;
  final double full;
  final double control;
  final double controlLg;
  final double controlXl;
  final double thumbnail;
  final double card;
  final double sheet;
  final double sheetBottom;
}

/// dimension
@immutable
class OtbonDimensionTokens {
  const OtbonDimensionTokens({
    required this.v0,
    required this.v2,
    required this.v4,
    required this.v6,
    required this.v8,
    required this.v10,
    required this.v12,
    required this.v16,
    required this.v20,
    required this.v24,
    required this.v26,
    required this.v28,
    required this.v32,
    required this.v36,
    required this.v40,
    required this.v44,
    required this.v48,
    required this.v52,
    required this.v56,
    required this.v60,
    required this.v64,
    required this.v80,
    required this.v96,
  });

  final double v0;
  final double v2;
  final double v4;
  final double v6;
  final double v8;
  final double v10;
  final double v12;
  final double v16;
  final double v20;
  final double v24;
  final double v26;
  final double v28;
  final double v32;
  final double v36;
  final double v40;
  final double v44;
  final double v48;
  final double v52;
  final double v56;
  final double v60;
  final double v64;
  final double v80;
  final double v96;
}

/// color
@immutable
class OtbonColorTokens {
  const OtbonColorTokens({
    required this.white,
    required this.black,
    required this.red,
    required this.orange,
    required this.yellow,
    required this.green,
    required this.teal,
    required this.blue,
    required this.purple,
    required this.brand,
    required this.gray,
    required this.bg,
    required this.fg,
    required this.border,
    required this.state,
  });

  final Color white;
  final Color black;
  final OtbonColorRampTokens red;
  final OtbonColorRampTokens orange;
  final OtbonColorRampTokens yellow;
  final OtbonColorRampTokens green;
  final OtbonColorRampTokens teal;
  final OtbonColorRampTokens blue;
  final OtbonColorRampTokens purple;
  final OtbonColorRampTokens brand;
  final OtbonColorRampTokens gray;
  final OtbonColorBgTokens bg;
  final OtbonColorFgTokens fg;
  final OtbonColorBorderTokens border;
  final OtbonColorStateTokens state;
}

/// state
@immutable
class OtbonColorStateTokens {
  const OtbonColorStateTokens({
    required this.hover,
    required this.pressed,
  });

  /// 마우스를 올렸을 때(포인터 기기만)
  final Color hover;
  /// 누르는 동안
  final Color pressed;
}

/// border
@immutable
class OtbonColorBorderTokens {
  const OtbonColorBorderTokens({
    required this.base,
    required this.subtle,
    required this.strong,
    required this.success,
    required this.warning,
    required this.danger,
    required this.info,
    required this.focus,
    required this.accent,
  });

  final Color base;
  final Color subtle;
  /// 입력창 테두리 등 눈에 띄어야 하는 경계
  final Color strong;
  final Color success;
  final Color warning;
  final Color danger;
  final Color info;
  /// 키보드 포커스 링. 브랜드와 관계없이 늘 파랑(ADR-0008 보충). 모든 바탕 위 3:1 이상
  final Color focus;
  final Color accent;
}

/// fg
@immutable
class OtbonColorFgTokens {
  const OtbonColorFgTokens({
    required this.base,
    required this.secondary,
    required this.tertiary,
    required this.disabled,
    required this.inverse,
    required this.success,
    required this.onSuccess,
    required this.warning,
    required this.onWarning,
    required this.danger,
    required this.onDanger,
    required this.info,
    required this.onInfo,
    required this.onAccentStrong,
    required this.accent,
    required this.accentSubtle,
    required this.onAccent,
  });

  final Color base;
  final Color secondary;
  final Color tertiary;
  final Color disabled;
  final Color inverse;
  final Color success;
  final Color onSuccess;
  final Color warning;
  final Color onWarning;
  final Color danger;
  final Color onDanger;
  final Color info;
  final Color onInfo;
  /// bg.accent-strong 위의 표시(체크 표시, 스위치 손잡이)
  final Color onAccentStrong;
  /// 바탕 위 브랜드 색 글자·링크
  final Color accent;
  final Color accentSubtle;
  /// 브랜드 색 배경 위 글자
  final Color onAccent;
}

/// bg
@immutable
class OtbonColorBgTokens {
  const OtbonColorBgTokens({
    required this.canvas,
    required this.surface,
    required this.surfaceRaised,
    required this.subtle,
    required this.inverse,
    required this.overlay,
    required this.success,
    required this.successSubtle,
    required this.warning,
    required this.warningSubtle,
    required this.danger,
    required this.dangerSubtle,
    required this.info,
    required this.infoSubtle,
    required this.accentStrong,
    required this.selected,
    required this.thumb,
    required this.shimmer,
    required this.accent,
    required this.accentHover,
    required this.accentPressed,
    required this.accentSubtle,
    required this.accentSubtlePressed,
  });

  /// 페이지 바닥
  final Color canvas;
  /// 카드·시트
  final Color surface;
  /// 떠 있는 면
  final Color surfaceRaised;
  /// 구분 띠, 보조 버튼
  final Color subtle;
  final Color inverse;
  /// 모달 뒤 딤
  final Color overlay;
  final Color success;
  final Color successSubtle;
  final Color warning;
  final Color warningSubtle;
  final Color danger;
  final Color dangerSubtle;
  final Color info;
  final Color infoSubtle;
  /// 작은 컨트롤(체크박스·스위치·탭 표시줄)의 브랜드 색. 바탕 대비 3:1 이상이 보장되는 단계
  final Color accentStrong;
  /// 고른 항목의 연한 면(사이드 내비 등). 진한 선택은 bg.inverse
  final Color selected;
  /// 연한 면(bg.subtle) 위에 떠 있는 손잡이(SegmentedControl·Slider). 다크에서는 바탕보다 밝게
  final Color thumb;
  /// Skeleton 위를 지나가는 밝은 띠. 바탕(bg.subtle)보다 밝다
  final Color shimmer;
  /// 브랜드 색 배경 (주요 버튼 등). 입력한 브랜드 색 그대로
  final Color accent;
  final Color accentHover;
  final Color accentPressed;
  final Color accentSubtle;
  final Color accentSubtlePressed;
}

/// red
@immutable
class OtbonColorRampTokens {
  const OtbonColorRampTokens({
    required this.v50,
    required this.v100,
    required this.v200,
    required this.v300,
    required this.v400,
    required this.v500,
    required this.v600,
    required this.v700,
    required this.v800,
    required this.v900,
    required this.v950,
  });

  final Color v50;
  final Color v100;
  final Color v200;
  final Color v300;
  final Color v400;
  final Color v500;
  final Color v600;
  final Color v700;
  final Color v800;
  final Color v900;
  final Color v950;
}
