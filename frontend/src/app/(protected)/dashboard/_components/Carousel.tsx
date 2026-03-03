import React from "react";
import Image from "next/image";
import { ArrowLeftIcon, ArrowRightIcon, ArrowRightCircleIcon, ArrowLeftCircleIcon } from "@heroicons/react/24/outline";
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination } from 'swiper/modules';


const Carousel: React.FC = ()=>{

    return (
        <>
            <div className="relative w-full !mb-[20px] !mt-[0px]">
                <div className="swiper-button-prev 2xl:w-[65px] lg:w-[50px] 2xl:h-[65px] lg:h-[50px]  rounded-full bg-[#fff] text-[#000] 2xl:text-[24px] lg:text-[20px] left-[20px]  z-10 lg:flex hidden ">
                    <ArrowLeftCircleIcon className="w-6 h-6"/>
                </div>
                <div className="testimonial_slider swiper">
                    <div className="swiper-wrapper">
                        <div className="swiper-slide !w-full rounded-[20px] overflow-hidden sm:h-auto h-[150px]">
                            <Image 
                                src="/images/slider1.jpg" 
                                alt="" 
                                className="w-full h-full object-cover object-center" 
                                width={825}
                                height={200}
                            />
                        </div>
                        <div className="swiper-slide !w-full rounded-[20px] overflow-hidden sm:h-auto h-[150px]">
                            <Image 
                                src="/images/slider1.jpg" 
                                alt="" 
                                className="w-full h-full object-cover object-center" 
                                width={825}
                                height={200}
                            />
                        </div>
                    </div>
                    <div className="swiper-pagination block lg:hidden"></div>
                </div>
                <div className="swiper-button-next 2xl:w-[65px] lg:w-[50px] 2xl:h-[65px] lg:h-[50px] rounded-full bg-[#fff] text-[#000] 2xl:text-[24px] lg:text-[20px] right-[20px]  z-10  lg:flex hidden">
                    <ArrowRightCircleIcon className="w-6 h-6"/>
                </div>
                {/* <div className="testimonial_slider">
                    <Swiper
                        modules={[Navigation, Pagination]}
                        slidesPerView={1}
                        //loop={true}
                        grabCursor={true}
                        pagination={{ clickable: true }}
                        navigation={{
                            nextEl: '.swiper-button-next',
                            prevEl: '.swiper-button-prev',
                        }}
                        >
                            <SwiperSlide>
                                <Image 
                                    src="/images/slider1.jpg" 
                                    alt="" 
                                    className="w-full h-full object-cover object-center" 
                                    width={825}
                                    height={200}
                                />
                            </SwiperSlide>
                            <SwiperSlide>
                                <Image 
                                    src="/images/slider1.jpg" 
                                    alt="" 
                                    className="w-full h-full object-cover object-center" 
                                    width={825}
                                    height={200}
                                />
                            </SwiperSlide>
                    </Swiper>
                    <div className="swiper-button-prev 2xl:w-[65px] lg:w-[50px] 2xl:h-[65px] lg:h-[50px]  rounded-full bg-[#fff] text-[#000] 2xl:text-[24px] lg:text-[20px] left-[20px]  z-10 lg:flex hidden ">
                        <ArrowLeftCircleIcon/>
                    </div>
                    <div className="swiper-button-next 2xl:w-[65px] lg:w-[50px] 2xl:h-[65px] lg:h-[50px] rounded-full bg-[#fff] text-[#000] 2xl:text-[24px] lg:text-[20px] right-[20px]  z-10  lg:flex hidden">
                        <ArrowRightCircleIcon />
                    </div>
                </div> */}
            </div>
        </>
    )
}

export default Carousel