type VoucherOption = {
    value: string;
    label: string;
    isSpecial?: boolean; // optional flag for "Own Amount"
};

const AIRTIME_VOUCHER_OPTIONS: VoucherOption[] = [
    { value: "5", label: "$5" },
    { value: "10", label: "$10" },
    { value: "15", label: "$15" },
    { value: "25", label: "$25" },
    { value: "30", label: "$30" },
    { value: "45", label: "$45" },
    { value: "own", label: "Own Amount", isSpecial: true },
];

const MNO_OPTIONS = [
    { value: "Econet", label: "Econet", img: "/images/eco-logo.png" },
    { value: "NetOne", label: "NetOne", img: "/images/netone.png" },
    { value: "Telecel", label: "Telecel", img: "/images/telecel.png" },
];

const AIRTIME_VOUCHER_OPTIONS_TWO: VoucherOption[] = [
    { value: "200", label: "ZWG 200" },
    { value: "300", label: "ZWG 300" },
    { value: "400", label: "ZWG 400" },
    { value: "500", label: "ZWG 500" },
    { value: "600", label: "ZWG 600" },
    { value: "700", label: "ZWG 700" },
    { value: "800", label: "ZWG 800" },
    { value: "1000", label: "ZWG 1000" },
    { value: "own", label: "Own Amount", isSpecial: true },
];


const ELECTRICITY_VOUCHER_OPTIONS = [
    { value: "10", label: "$10" },
    { value: "15", label: "$15" },
    { value: "25", label: "$25" },
    { value: "35", label: "$35" },
    { value: "50", label: "$50" },
    { value: "60", label: "$60" },
    { value: "70", label: "$70" },
    { value: "90", label: "$90" },
    { value: "own", label: "Own Amount", isSpecial: true },
];

const ELECTRICITY_VOUCHER_OPTIONS_TWO = [
    { value: "300", label: "ZIG 300" },
    { value: "500", label: "ZIG 500" },
    { value: "800", label: "ZIG 800" },
    { value: "1000", label: "ZIG 1000" },
    { value: "1500", label: "ZIG 1500" },
    { value: "2000", label: "ZIG 2000" },
    { value: "2500", label: "ZIG 2500" },
    { value: "3000", label: "ZIG 3000" },
    { value: "own", label: "Own Amount", isSpecial: true },
];

export {
    AIRTIME_VOUCHER_OPTIONS,
    MNO_OPTIONS,
    AIRTIME_VOUCHER_OPTIONS_TWO,
    ELECTRICITY_VOUCHER_OPTIONS,
    ELECTRICITY_VOUCHER_OPTIONS_TWO,
}