import { COUNTRIES, GOVERNORATES } from "@/lib/constants";

// The options of a location picker: Egypt's governorates, then other countries.
export function LocationOptions() {
  return (
    <>
      <optgroup label="مصر">
        {GOVERNORATES.map((g) => <option key={g}>{g}</option>)}
      </optgroup>
      <optgroup label="دول تانية">
        {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
      </optgroup>
    </>
  );
}
