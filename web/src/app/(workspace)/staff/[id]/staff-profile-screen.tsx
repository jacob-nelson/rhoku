"use client";

import { Calendar, Droplet, GraduationCap, Mail, MapPin, Phone, User } from "lucide-react";

import { StaffDetailItem } from "@/components/screens/staff-detail";
import { formatDate } from "@/lib/format";
import { useAcademy } from "@/lib/store";

export function StaffProfileScreen({ id }: { id: string }) {
  const data = useAcademy();
  const person = data.staff.find((item) => item.id === id);
  if (!person) return null;

  return (
    <div className="grid gap-4">
      <section className="overflow-hidden rounded-xl bg-white ring-1 ring-foreground/10">
        <div className="grid md:grid-cols-2">
          <div className="grid gap-5 p-5 md:border-r">
            <h2 className="font-heading text-base font-bold">Contact</h2>
            <StaffDetailItem icon={Phone} label="Contact" value={person.contact || "—"} />
            <StaffDetailItem icon={Mail} label="Email" value={person.email || "—"} />
            <StaffDetailItem icon={MapPin} label="Address" value={person.address || "—"} />
          </div>
          <div className="grid gap-5 border-t p-5 md:border-t-0">
            <h2 className="font-heading text-base font-bold">Employment</h2>
            <StaffDetailItem
              icon={GraduationCap}
              label="Qualifications"
              value={person.qualifications.join(", ") || "—"}
            />
            <StaffDetailItem
              icon={Calendar}
              label="Joined"
              value={person.joinedOn ? formatDate(person.joinedOn) : "—"}
            />
            <StaffDetailItem
              icon={Calendar}
              label="Relieved"
              value={person.relievedOn ? formatDate(person.relievedOn) : "Not relieved"}
            />
          </div>
        </div>
      </section>
      <section className="grid gap-5 rounded-xl bg-white p-5 ring-1 ring-foreground/10">
        <h2 className="font-heading text-base font-bold">Personal</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <StaffDetailItem icon={User} label="Gender" value={person.gender || "—"} />
          <StaffDetailItem icon={Droplet} label="Blood group" value={person.bloodGroup || "—"} />
        </div>
      </section>
    </div>
  );
}
