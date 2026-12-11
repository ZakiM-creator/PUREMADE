import colors from "@/src/lib/colors.json";
import type { KeyboardTypeOptions } from "react-native";
import { Text, TextInput, View } from "react-native";

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  secureTextEntry?: boolean;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  multiline?: boolean;
  helper?: string;
  error?: string;
  maxLength?: number;
  editable?: boolean;
};

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  secureTextEntry = false,
  autoCapitalize = "sentences",
  multiline = false,
  helper,
  error,
  maxLength,
  editable = true,
}: FieldProps) {
  return (
    <View className="gap-2">
      <Text className="text-sm font-medium text-ink">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        editable={editable}
        className={`w-full rounded-xl border ${error ? "border-danger" : "border-control"} bg-surface px-4 text-base text-ink ${multiline ? "min-h-28 py-3" : "h-12"}`}
        maxLength={maxLength}
        multiline={multiline}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
        textAlignVertical={multiline ? "top" : "center"}
        value={value}
      />
      {error ? <Text accessibilityRole="alert" className="text-xs leading-5 text-danger">{error}</Text> : null}
      {helper ? <Text className="text-xs leading-5 text-muted">{helper}</Text> : null}
    </View>
  );
}
