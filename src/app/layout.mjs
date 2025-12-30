'use client'
import { Inter } from 'next/font/google'
import {Providers} from "./providers.mjs";
import './globals.css'
import Background from '@/components/Background/Background.mjs';


export default function RootLayout({ children }) {

  return (
    <html lang="en">
        <head>
          <title>Ripple Live - Sing with Friends</title>
        </head>
        <body className="dark">
        <Background />
        <Providers>
          {children}
        </Providers>
        </body>
    </html>
  )
}
