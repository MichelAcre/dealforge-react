import React from 'react'
import style from './Notification.module.css'
import { useNotification } from "../../context/NotificationContext"

const Notification = () => {

  const { notification } = useNotification();

  if (!notification) return null;

  return (
    <div className={`${style.notiBody} w-500`}>
      {notification.message}
    </div>
  )
}

export default Notification
