import type { PropsWithChildren } from "react";
import { Pressable, Text } from "react-native";

type AppButtonProps = PropsWithChildren<{
  onPress: () => void;
  variant?: "primary" | "secondary" | "plain" | "danger";
  disabled?: boolean;
}>;

const buttonStyles = {
  primary: "border-brand bg-brand",
  secondary: "border-line bg-white",
  plain: "border-transparent bg-transparent",
  danger: "border-red-700 bg-red-700",
};

const textStyles = {
  primary: "text-white",
  secondary: "text-ink",
  plain: "text-muted",
  danger: "text-white",
};

export function AppButton({
  children,
  onPress,
  variant = "primary",
  disabled = false,
}: AppButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      className={`min-h-12 items-center justify-center rounded-xl border px-4 py-3 ${buttonStyles[variant]} ${disabled ? "opacity-50" : "active:opacity-75"}`}
      disabled={disabled}
      onPress={onPress}
    >
      <Text className={`text-center text-base font-semibold ${textStyles[variant]}`}>
        {children}
      </Text>
    </Pressable>
  );
}
