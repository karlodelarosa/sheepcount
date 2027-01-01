import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { OutreachContactInput } from "@/lib/supabase/outreach";

export const EMPTY_CONTACT: OutreachContactInput = {
  firstName: "",
  lastName: "",
  phone: "",
  email: "",
  socialContact: "",
  place: "",
  wantsFollowUp: false,
};

export function Optional() {
  return <span className="font-normal text-muted-foreground">(optional)</span>;
}

export function ContactFields({
  value,
  onChange,
  disabled,
}: {
  value: OutreachContactInput;
  onChange: (value: OutreachContactInput) => void;
  disabled: boolean;
}) {
  const field = (
    name: Exclude<keyof OutreachContactInput, "wantsFollowUp">,
    maxLength: number,
  ) => ({
    id: `outreach-${name}`,
    value: value[name],
    maxLength,
    disabled,
    className: "rounded-xl",
    autoComplete: "off",
    onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
      onChange({ ...value, [name]: event.target.value }),
  });

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-3">
        <div className="grid gap-2">
          <Label htmlFor="outreach-firstName">First Name</Label>
          <Input {...field("firstName", 80)} placeholder="Juan" required />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="outreach-lastName">
            Last Name <Optional />
          </Label>
          <Input {...field("lastName", 80)} placeholder="Dela Cruz" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-3">
        <div className="grid gap-2">
          <Label htmlFor="outreach-phone">
            Phone <Optional />
          </Label>
          <Input
            {...field("phone", 40)}
            type="tel"
            placeholder="0917 123 4567"
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="outreach-socialContact">
            Social media <Optional />
          </Label>
          <Input
            {...field("socialContact", 200)}
            placeholder="@handle or profile link"
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="outreach-email">
            Email <Optional />
          </Label>
          <Input
            {...field("email", 200)}
            type="email"
            placeholder="juan@example.com"
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="outreach-place">
            Campus or place <Optional />
          </Label>
          <Input {...field("place", 160)} placeholder="UP Diliman" />
        </div>
      </div>
      <Checkbox
        checked={value.wantsFollowUp}
        disabled={disabled}
        onCheckedChange={wantsFollowUp => onChange({ ...value, wantsFollowUp })}
        label="Agreed to be contacted for follow-up"
      />
    </div>
  );
}
