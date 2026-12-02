import { useState } from "react";
import { auth, displayName, displayPhone, initialOf, session, useSignedInUser } from "@/features/session";
import { errorMessage } from "@/shared/lib/errors";
import { Button } from "@/shared/ui/button";
import { NavBar, useBack } from "@/shared/ui/controls";
import { Icon } from "@/shared/ui/icon";
import { toast } from "@/shared/ui/toaster";

/** "P Edit Profile", name only: avatar initial, Нэр, the locked phone, and a white Хадгалах. */
export function EditProfilePage() {
  const user = useSignedInUser();
  const back = useBack();
  const [name, setName] = useState(user?.name ?? "");
  const [saving, setSaving] = useState(false);
  const typed = name.trim();
  const phone = user ? displayPhone(user) : null;

  const save = async () => {
    if (saving) return;
    if (!typed) return toast("Please enter your name", { error: true });
    setSaving(true);
    try {
      session.userUpdated(await auth.updateName(typed));
      toast("Saved");
      back();
    } catch (e) {
      toast(e instanceof Error && "reason" in e ? errorMessage(e) : "Failed to save", { error: true });
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-80px)] max-w-[560px] flex-col">
      <NavBar title="Edit profile" centered />
      <form
        className="flex flex-1 flex-col"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <div className="flex-1 space-y-[18px] px-4 pt-6 md:px-0">
          <div className="mx-auto grid size-24 animate-[pop_450ms_var(--ease-spring-gentle)_both] place-items-center rounded-full border-2 border-white bg-elevated text-[36px] font-semibold">
            {initialOf(typed || (user ? displayName(user) : "B"))}
          </div>
          <div className="space-y-2 pt-2.5">
            <label htmlFor="name" className="text-caption text-white/55">Name</label>
            <input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              placeholder="Enter your name"
              className="h-[52px] w-full rounded-xl border border-white/8 bg-card px-4 text-[15px] font-medium outline-none transition-colors duration-150 placeholder:text-white/35 focus:border-white/90"
            />
          </div>
          {phone ? (
            <div className="space-y-2">
              <p className="text-caption text-white/55">Phone number</p>
              <div className="flex h-[52px] items-center gap-2.5 rounded-xl border border-white/8 bg-card pl-4 pr-3.5 text-[15px] font-medium">
                <span className="text-white/60">+976</span>
                <span aria-hidden className="h-5 w-px bg-white/12" />
                <span className="flex-1 text-white/45">{phone}</span>
                <Icon name="lock" size={16} className="text-white/45" />
              </div>
              <p className="text-[11px] text-white/40">Phone number cannot be changed</p>
            </div>
          ) : null}
        </div>
        <div className="px-4 pb-[calc(env(safe-area-inset-bottom)+10px)] pt-3 md:px-0 md:pb-10">
          <Button type="submit" block loading={saving} className="rounded-xl">
            Save
          </Button>
        </div>
      </form>
    </main>
  );
}
