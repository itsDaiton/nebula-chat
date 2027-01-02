import { format, parse } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { SegmentedControl } from '@/shared/components/SegmentedControl';
import { useUserActions } from '@/modules/admin/users/hooks/useUserActions';
import type { BanDialogProps, BanValues } from '@/modules/admin/users/types/types';
import { banSchema } from '@/modules/admin/users/utils/banSchema';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import { Calendar } from '@/shared/components/ui/calendar';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog';
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from '@/shared/components/ui/field';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/popover';
import { Textarea } from '@/shared/components/ui/textarea';
import { isAfterUtcToday } from '@/shared/utils/dayKey';

const text = resources.admin.users.ban;

/** Ban with a reason, permanent or until a future day (ends at the end of that UTC day). */
export const BanDialog = ({ user, open, onClose }: BanDialogProps) => {
  const { ban } = useUserActions(user);
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<BanValues>({
    resolver: zodResolver(banSchema),
    mode: 'onTouched',
    defaultValues: { reason: '', note: '', duration: 'permanent', until: '' },
  });
  const [duration, untilDay] = watch(['duration', 'until']);
  const selected = untilDay ? parse(untilDay, 'yyyy-MM-dd', new Date()) : undefined;

  const close = () => {
    reset();
    onClose();
  };

  const onSubmit = ({ reason, note, duration: kind, until }: BanValues) =>
    ban.mutate(
      {
        id: user.id,
        data: {
          reason,
          ...(note && { note }),
          ...(kind === 'until' && { expiresAt: `${until}T23:59:59.000Z` }),
        },
      },
      { onSuccess: close },
    );

  return (
    <AlertDialog open={open} onOpenChange={close}>
      <AlertDialogContent className="sm:max-w-md">
        <form
          noValidate
          className="grid gap-4"
          onSubmit={(event) => void handleSubmit(onSubmit)(event)}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>{text.title(user.email)}</AlertDialogTitle>
            <AlertDialogDescription>{text.description}</AlertDialogDescription>
          </AlertDialogHeader>
          {(['reason', 'note'] as const).map((name) => {
            const error = errors[name];
            return (
              <Field key={name} data-invalid={Boolean(error)}>
                <FieldLabel htmlFor={`ban-${name}`}>
                  {text[name]}{' '}
                  <span className="font-normal text-muted-foreground">{text[`${name}Hint`]}</span>
                </FieldLabel>
                <Textarea
                  id={`ban-${name}`}
                  aria-invalid={Boolean(error)}
                  aria-errormessage={error && `ban-${name}-error`}
                  {...register(name)}
                />
                {error && <FieldError id={`ban-${name}-error`}>{error.message}</FieldError>}
              </Field>
            );
          })}
          <FieldSet>
            <FieldLegend variant="label">{text.duration}</FieldLegend>
            <div>
              <SegmentedControl
                label={text.duration}
                value={duration}
                options={[
                  { value: 'permanent', label: text.permanent },
                  { value: 'until', label: text.untilDate },
                ]}
                onChange={(next) => setValue('duration', next, { shouldValidate: true })}
              />
            </div>
            {duration === 'until' && (
              <Field data-invalid={Boolean(errors.until)}>
                {/* Field stretches its direct children; the wrapper keeps the button its own width. */}
                <div>
                  <Popover>
                    <PopoverTrigger
                      aria-label={text.date}
                      aria-invalid={Boolean(errors.until)}
                      aria-errormessage={errors.until && 'ban-until-error'}
                      className="flex h-[34px] max-sm:min-h-11 w-48 items-center gap-2 rounded-md border border-transparent bg-raised px-3 hover:bg-raised-hover text-sm aria-invalid:border-destructive"
                    >
                      <CalendarIcon className="size-4 text-muted-foreground" />
                      {selected ? format(selected, 'd MMM yyyy') : text.pickDate}
                    </PopoverTrigger>
                    <PopoverContent align="start" className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={selected}
                        onSelect={(day) =>
                          setValue('until', day ? format(day, 'yyyy-MM-dd') : '', {
                            shouldValidate: true,
                          })
                        }
                        disabled={(day) => !isAfterUtcToday(day)}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                {errors.until && (
                  <FieldError id="ban-until-error">{errors.until.message}</FieldError>
                )}
              </Field>
            )}
          </FieldSet>
          <AlertDialogFooter>
            <Button type="button" variant="outline" onClick={close}>
              {resources.admin.users.actions.cancel}
            </Button>
            <Button type="submit" variant="destructive-solid" loading={ban.isPending}>
              {ban.isPending ? text.confirming : text.confirm}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
};
