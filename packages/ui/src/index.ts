/**
 * @common-market/ui — 공용 프레젠테이션 컴포넌트 (소유: publisher)
 * 스타일은 앱 루트에서 `import "@common-market/ui/styles.css";` 1회 로드.
 * 사용법·연결 규약은 packages/ui/README.md 참조.
 */

// 버튼
export { Button, TextLink } from "./components/Button";
export type { ButtonProps, ButtonVariant, ButtonSize, TextLinkProps } from "./components/Button";

// 폼
export { FormField, Input, PasswordInput, FormBanner } from "./components/FormField";
export type {
  FormFieldProps,
  InputProps,
  PasswordInputProps,
  FormBannerProps,
} from "./components/FormField";
export { Checkbox } from "./components/Checkbox";
export type { CheckboxProps } from "./components/Checkbox";
export { QuantityStepper } from "./components/QuantityStepper";
export type { QuantityStepperProps } from "./components/QuantityStepper";

// 뱃지
export { Badge } from "./components/Badge";
export type { BadgeProps, BadgeVariant } from "./components/Badge";

// 피드백
export { Toast, ToastRegion } from "./components/Toast";
export type { ToastProps, ToastRegionProps } from "./components/Toast";
export { Modal } from "./components/Modal";
export type { ModalProps } from "./components/Modal";
export { ProgressOverlay } from "./components/ProgressOverlay";
export type { ProgressOverlayProps } from "./components/ProgressOverlay";
export { Skeleton, SkeletonText } from "./components/Skeleton";
export type { SkeletonProps, SkeletonTextProps } from "./components/Skeleton";
export { Spinner } from "./components/Spinner";
export type { SpinnerProps } from "./components/Spinner";

// 화면 패턴
export { StatusPanel } from "./components/StatusPanel";
export type { StatusPanelProps, StatusPanelTone } from "./components/StatusPanel";
export { StickyActionBar } from "./components/StickyActionBar";
export type { StickyActionBarProps } from "./components/StickyActionBar";
export { SelectableCard } from "./components/SelectableCard";
export type { SelectableCardProps } from "./components/SelectableCard";
export { CartItemRow } from "./components/CartItemRow";
export type { CartItemRowProps, CartItemStatus, CartItemAnimal } from "./components/CartItemRow";

// 유틸
export { formatPrice } from "./utils/format";
