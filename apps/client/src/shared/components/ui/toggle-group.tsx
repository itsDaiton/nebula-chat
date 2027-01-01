import { Toggle as TogglePrimitive } from '@base-ui/react/toggle';
import { ToggleGroup as ToggleGroupPrimitive } from '@base-ui/react/toggle-group';

const ToggleGroup = <Value extends string>({ ...props }: ToggleGroupPrimitive.Props<Value>) => (
  <ToggleGroupPrimitive data-slot="toggle-group" {...props} />
);

const ToggleGroupItem = <Value extends string>({ ...props }: TogglePrimitive.Props<Value>) => (
  <TogglePrimitive data-slot="toggle-group-item" {...props} />
);

export { ToggleGroup, ToggleGroupItem };
