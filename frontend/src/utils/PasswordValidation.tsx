'use client'
import React, { useEffect, useMemo } from 'react'
// import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
// import { faCircleCheck, faTimesCircle } from '@fortawesome/free-solid-svg-icons'

interface ValiidationRules{
    id : string,
    msg : string,
    test : (val:string)=>boolean
}

interface PasswordValidationProps {
  password: string;
  isValid: Record<string, boolean>;
  setIsValid: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
}


const PasswordValidation: React.FC<PasswordValidationProps> = ({ password, setIsValid, isValid}) => {

    const rules: ValiidationRules[] = useMemo(()=>[
        { id: "minLength", msg: "Minimum 8 characters", test: (val) => val.length >= 8 },
        { id: "upper", msg: "At least one uppercase letter", test: (val) => /[A-Z]/.test(val) },
        { id: "lower", msg: "At least one lowercase letter", test: (val) => /[a-z]/.test(val) },
        { id: "digit", msg: "At least one digit", test: (val) => /[0-9]/.test(val) },
        { id: "special", msg: "At least one special character", test: (val) => /[@$#!%*?&]/.test(val) },
    ],[]);

  // useEffect(() => {
  //  const status: Record<string, boolean> = {};
  //   rules.forEach((rule) => {
  //     status[rule.id] = rule.test(password);
  //   });
  //   setIsValid(status);
  // },[password]);

    const validate = useMemo(()=>{
      const status: Record<string, boolean> = {};
      rules.forEach((rule) => {
      status[rule.id] = rule.test(password);
    }); 
    return status
    },[password, rules])
   
    useEffect(()=>{
      setIsValid(validate)
    }, [validate, setIsValid])


  if (!password) return null;

  return (
    <div>
      <ul>
        {
          
          rules.map((rule)=>{
            return(
              <li key={rule.id} >
                {/* <FontAwesomeIcon
                  icon={isValid[rule.id] ? faCircleCheck : faTimesCircle}
                  className={isValid[rule.id]  ? "text-green-600" :"text-red-600"}
                />{" "} */}
                {rule.msg}
                </li>
            )
          })
        }
      </ul>
    </div>
  )
}

export default PasswordValidation

