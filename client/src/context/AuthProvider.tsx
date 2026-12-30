import { useState } from "react";
import type { ReactNode } from "react";
import { AuthContext } from "./AuthContext";

interface AuthProviderProps {
    children: ReactNode
}

export const AuthProvider = ({children}: AuthProviderProps) => {
    // Restore token when application starts
    const [token, setToken] = useState<string | null>(() => {
        return localStorage.getItem('token')
    })

    const login = (newToken: string) => {
        // Save token and update components immediately
        localStorage.setItem('token', newToken)
        setToken(newToken)
    }

    const logout = () => {
        // Clear token from local storage and React state
        localStorage.removeItem('token')
        setToken(null)
    }

    return (
        <AuthContext value={{token, login, logout}}>
            {children}
        </AuthContext>
    )
}