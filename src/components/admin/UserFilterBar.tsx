import { useTranslation } from "react-i18next";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ACCESS_OPTIONS,
  APPROVAL_OPTIONS,
  INVITATION_OPTIONS,
  REGISTRATION_OPTIONS,
  type UserFilterState,
} from "@/lib/userFilters";

interface UserFilterBarProps {
  filters: UserFilterState;
  onChange: (next: UserFilterState) => void;
  onClear: () => void;
  roles: string[];
  activeCount: number;
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
        {label}:
      </span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="h-9 w-[150px] sm:w-[165px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function UserFilterBar({ filters, onChange, onClear, roles, activeCount }: UserFilterBarProps) {
  const { t } = useTranslation();

  const roleOptions = [
    { value: "all", label: t("adminUsers.filters.allRoles", { defaultValue: "Todas" }) },
    ...roles.map((role) => ({ value: role, label: role.toUpperCase() })),
  ];

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <FilterSelect
        label={t("adminUsers.filters.registration", { defaultValue: "Cadastro" })}
        value={filters.registration}
        options={REGISTRATION_OPTIONS}
        onChange={(value) => onChange({ ...filters, registration: value as UserFilterState["registration"] })}
      />
      <FilterSelect
        label={t("adminUsers.filters.invitation", { defaultValue: "Convite" })}
        value={filters.invitation}
        options={INVITATION_OPTIONS}
        onChange={(value) => onChange({ ...filters, invitation: value as UserFilterState["invitation"] })}
      />
      <FilterSelect
        label={t("adminUsers.filters.access", { defaultValue: "Acesso" })}
        value={filters.access}
        options={ACCESS_OPTIONS}
        onChange={(value) => onChange({ ...filters, access: value as UserFilterState["access"] })}
      />
      <FilterSelect
        label={t("adminUsers.filters.role", { defaultValue: "Categoria" })}
        value={filters.role}
        options={roleOptions}
        onChange={(value) => onChange({ ...filters, role: value })}
      />
      <FilterSelect
        label={t("adminUsers.filters.approval", { defaultValue: "Situação" })}
        value={filters.approval}
        options={APPROVAL_OPTIONS}
        onChange={(value) => onChange({ ...filters, approval: value as UserFilterState["approval"] })}
      />

      {activeCount > 0 && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClear}
          className="h-9 px-3 text-xs text-muted-foreground"
        >
          <X className="w-3.5 h-3.5 mr-1" />
          {t("adminUsers.filters.clear", { defaultValue: "Limpar filtros" })}
          <span className="ml-1 font-semibold">({activeCount})</span>
        </Button>
      )}
    </div>
  );
}
