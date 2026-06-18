import React from 'react'

const CardUser = ({ img, nome }) => {
  return (
    <>
    <div className='CardUser'>
      <img className='CardUser-img' src={img}></img>
      <div className='CardUser-content'>
        <h2 className='borda-black m-0'>{nome}</h2>
        <div className='AddCartUser'>
        <div className='AddCartUserBtnContainer borda-black'>
        <button className='AddCartUserBtn'>+ Carrinho</button>
        </div>
        <h4 className='borda-black' style={{ margin: 0}}>⭐⭐⭐</h4>
        </div>
      </div>
    </div>
    </>
  )
}

export default CardUser
