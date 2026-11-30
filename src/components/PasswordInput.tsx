'use client';

import { useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/** Campo de senha com o olho para mostrar e esconder (todos os campos de senha do projecto o têm). */
export default function PasswordInput({ wrapperClassName = '', className = '', ...props }: InputHTMLAttributes<HTMLInputElement> & { wrapperClassName?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className={`relative ${wrapperClassName}`}>
      <input {...props} type={show ? 'text' : 'password'} className={`${className} w-full pr-9`} />
      <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Esconder senha' : 'Mostrar senha'} className="absolute inset-y-0 right-0 flex w-9 items-center justify-center text-[#50575e] hover:text-[#1d2327]">
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}
