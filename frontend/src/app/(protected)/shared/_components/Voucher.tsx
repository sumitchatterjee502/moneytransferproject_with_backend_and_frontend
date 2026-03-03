import { memo } from 'react';

type VoucherOptionType = {
  value: string;
  label: string;
  isSpecial?: boolean;
};

type VoucherOptionProps = {
  option: VoucherOptionType;
  register: any;
  name?: string;
};

type VoucherSelectorProps = {
  register: any;
  name?: string;
  options: VoucherOptionType[];
};

const VoucherOption = memo(({ option, register, name = 'voucher' }: VoucherOptionProps) => {
  const baseClasses = "w-full text-center p-2.5 lg:p-2.5 rounded-[10px] lg:rounded-[10px] font-semibold flex items-center justify-center transition-colors duration-200";
  const sizeClasses = "text-sm lg:text-base 2xl:text-lg min-w-[65px] lg:min-w-[80px] 2xl:min-w-[93px] h-10 lg:h-20 2xl:h-[87px]";
  const colorClasses = option.isSpecial
    ? "bg-[#6634B1] text-white peer-checked:bg-[#EE34B1]"
    : "bg-[#E9E9E9] text-[#535353] peer-checked:bg-[#EE34B1] peer-checked:text-white";

  return (
    <label className="cursor-pointer">
      <input
        type="radio"
        value={option.value}
        {...register(name)}
        className="peer hidden"
      />
      <div className={`${baseClasses} ${sizeClasses} ${colorClasses}`}>
        <b>{option.label}</b>
      </div>
    </label>
  );
});

VoucherOption.displayName = 'VoucherOption';

const VoucherSelector = memo(({ register, name = 'voucher', options }: VoucherSelectorProps) => (
  <div className="flex flex-wrap gap-[15px] w-full">
    {options.map((option) => (
      <VoucherOption
        key={option.value}
        option={option}
        register={register}
        name={name}
      />
    ))}
  </div>
));

VoucherSelector.displayName = 'VoucherSelector';

export default VoucherSelector;