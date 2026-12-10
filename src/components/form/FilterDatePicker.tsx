import { DatePicker, type DatePickerProps } from "./DatePicker";

export type FilterDatePickerProps = Omit<DatePickerProps, "variant">;

/** DatePicker for a FilterField: bare trigger, calendar hanging from the right of the FilterField box. */
export function FilterDatePicker(props: FilterDatePickerProps) {
  return <DatePicker {...props} variant="filter" />;
}
