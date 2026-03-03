'use client';
import React from 'react';

const ProgressBar = ({ currentStep }: { currentStep: number }) => {
    const getStepCircleClass = (step: any) => {
        return step <= currentStep
            ? "2xl:w-[46px] lg:w-[35px] w-[30px] 2xl:h-[46px] lg:h-[35px] h-[30px] flex items-center justify-center rounded-full 2xl:text-[18px] lg:text-[16px] text-[15px] text-white z-10 bg-[#EE34B1]"
            : "2xl:w-[46px] lg:w-[35px] w-[30px] 2xl:h-[46px] lg:h-[35px] h-[30px] flex items-center justify-center rounded-full 2xl:text-[18px] lg:text-[16px] text-[15px] text-white z-10 bg-[#999999]";
    };
    const getLineClass = (step: any) => {
        return `flex-1 h-[2px] ${step < currentStep ? "bg-[#EE34B1]" : "bg-[#999999]"}`;
    };

    return (
        <div className="flex justify-between items-center 2xl:mb-[50px] lg:mb-[30px] mb-[0]  xl:max-w-[800px] lg:max-w-[450px] mx-auto lg:flex hidden">
            <div className="flex items-center w-full relative">
                <div id="step1" className={getStepCircleClass(1)}>1</div>
                <div id="line1" className={getLineClass(1)}></div>
            </div>
            <div className="flex items-center w-full relative">
                <div id="step2" className={getStepCircleClass(2)}>2</div>
                <div id="line2" className={getLineClass(2)}></div>
            </div>
            <div className="flex items-center w-fit">
                <div id="step3" className={getStepCircleClass(3)}>3</div>
            </div>
        </div>
    )
}

export default ProgressBar;