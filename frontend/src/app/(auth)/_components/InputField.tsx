import { FieldError, UseFormRegister, Path, FieldValues } from 'react-hook-form';

interface InputFieldProps<TFormValues extends FieldValues> {
    label: string;
    name: Path<TFormValues>;
    register: UseFormRegister<TFormValues>;
    error?: FieldError;
    type?: string;
    placeholder: string;
}

/**
 * Reusable form input field component with validation support
 * 
 * @template TFormValues - Type of the form values object
 */
const InputField = <TFormValues extends FieldValues>({
    label,
    name,
    register,
    error,
    type = "text",
    placeholder
}: InputFieldProps<TFormValues>) => {
    return (
        <div>
            <label className="block text-sm font-medium text-gray-700">{label}</label>
            <input
                type={type}
                {...register(name)}
                placeholder={placeholder}
                className="mt-1 w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {error && (
                <p className="text-red-500 text-sm text-right">{error.message}</p>
            )}
        </div>
    );
};

export { InputField };