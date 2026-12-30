import { createContext, useContext } from "react";

interface IAuthContext {
    token: string | null
    login: (token: string) => void
    logout: () => void
}

export const AuthContext = createContext<IAuthContext | null>(null)

export const useAuth = () => {
    const context = useContext(AuthContext)
    
    if (context === null) {
        throw new Error('useAuth must be used inside AuthProvider')
    }

    return context
}