import { Autocomplete, TextField } from '@mui/material';

export interface ChipsInputProps {
  value?: string[];
  onChange: (value: string[] | undefined) => void;
  placeholder?: string;
}

/** Editor for a `[]string` field (SANs, nodePortAddresses, excludeCIDRs, ...). */
export function ChipsInput({ value, onChange, placeholder }: ChipsInputProps) {
  return (
    <Autocomplete
      multiple
      freeSolo
      size="small"
      options={[]}
      value={value ?? []}
      onChange={(_e, newValue) => onChange(newValue.length ? newValue : undefined)}
      renderInput={params => <TextField {...params} placeholder={placeholder} size="small" />}
    />
  );
}

export default ChipsInput;
