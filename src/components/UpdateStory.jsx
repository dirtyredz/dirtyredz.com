export default function UpdateStory() {
  return (
    <>
      <small>Command Deck · Missed until after release</small>
      <h3>The checks passed. The real update took 471 seconds.</h3>
      <p>
        Of those 471 seconds, the app was unavailable for 46. My original target for a prepared
        update was under 20 seconds from clicking Update until the app was fully usable again.
      </p>
      <p>
        My checks covered individual parts. They missed how long the whole update took on an
        installed copy. I now require that measurement before I call the job done.
      </p>
    </>
  )
}
