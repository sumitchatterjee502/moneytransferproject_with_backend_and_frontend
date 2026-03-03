'use client';
// import Navbar from "./_components/Navbar";
import Carousel from "./_components/Carousel";
import ActionCard from "./_components/ActionCard";
import UnpaidBill from "./_components/UnpaidBill";
import TotalTransaction from "./_components/TotalTransaction";
import PreviousTransaction from "./_components/PreviousTransaction";

export default function DashboardPage() {
    return (
        <>        
            {/* <Carousel/> */}
            <div className="flex xl:flex-row flex-col gap-[20px]">
                {/* Right panel */}
                <div className="xl:w-[100%] w-full">
                    <ActionCard/>
                    <PreviousTransaction/>
                </div>
                
            </div>
          
        </>

    );
}