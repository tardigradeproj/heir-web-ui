import { ToggleButton, ToggleButtonGroup } from '@mui/material';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: SegmentedOption<T>[];
}

/** A small radio-like mode picker (e.g. Storage tab's existing/new/none Secret choice). */
export function Segmented<T extends string>({ value, onChange, options }: SegmentedProps<T>) {
  return (
    <ToggleButtonGroup
      exclusive
      size="small"
      value={value}
      onChange={(_e, next) => next && onChange(next)}
      sx={{ textTransform: 'none' }}
    >
      {options.map(opt => (
        <ToggleButton key={opt.value} value={opt.value} sx={{ textTransform: 'none' }}>
          {opt.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}

export default Segmented;
