import { BirthdateField } from "@/components/birthdate-field";

type MemberSinceFieldProps = {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  /** Set once the person has an ID, which no longer follows the date. */
  memberId?: string;
};

export function MemberSinceField({
  memberId,
  ...props
}: MemberSinceFieldProps) {
  return (
    <div className="space-y-2">
      <BirthdateField
        name="memberSince"
        label="Member since"
        yearOnly
        {...props}
      />
      <p className="text-xs text-muted-foreground">
        {memberId
          ? `Changing this does not change their member ID, ${memberId}.`
          : "The year goes into their permanent member ID. The year alone is enough, or leave this blank if you don't know it yet."}
      </p>
    </div>
  );
}
