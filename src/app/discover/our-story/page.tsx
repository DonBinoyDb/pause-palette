import Image from "next/image";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BackButton from "@/components/BackButton";

function LogoIllustration({ isMobile }: { isMobile?: boolean }) {
  return (
    <div className={`w-full flex ${isMobile ? "justify-center py-2" : "justify-center lg:pr-12 lg:pt-12"}`}>
      <div className={`relative ${isMobile ? "w-[200px] h-[200px]" : "w-[230px] h-[230px]"}`}>
        <Image
          src="/images/logo1.png"
          alt="Pause Palette Logo"
          fill
          className="object-contain"
          priority
        />
      </div>
    </div>
  );
}

function FromOurSketchbook() {
  return (
    <div className="space-y-5 text-gray-500 text-[14px] leading-[1.8]">
      <h2 className="font-garamond text-gray-500 text-[14px] font-medium uppercase tracking-[0.1em] mb-4">
        FROM OUR SKETCHBOOK TO YOUR SOUL
      </h2>
      <p>
        Pause Palette began with two architects, a shared love for illustration, and a thought 
        that stayed with us:
      </p>
      <p>
        What if our little illustrations could live beyond our sketchbooks?
      </p>
      <p>
        That thought opened a new creative world within our design studio, Pause — one 
        where the things we notice, draw and imagine could leave the page and find a 
        new canvas in fabric.
      </p>
      <p>
        What began as a playful idea gradually became Pause Palette, creating thoughtful, 
        expressive pieces designed to be worn, treasured and made part of your everyday.
      </p>
    </div>
  );
}

function BeyondTheSketchbook() {
  return (
    <div className="space-y-5 text-gray-500 text-[14px] leading-[1.8] lg:pr-12">
      <h2 className="font-garamond text-gray-500 text-[14px] font-medium uppercase tracking-[0.1em] mb-4 lg:mb-8">
        BEYOND THE SKETCHBOOK
      </h2>
      <p>
        Every Pause Palette collection begins as an original hand-drawn illustration 
        — inspired by small observations, fleeting feelings, nature, architecture, 
        travel, and the details we pause to notice.
      </p>
      <p>
        Through thoughtfully considered print and embroidery, these illustrations 
        move from paper to fabric, taking on a new form while preserving the 
        story from which they began.
      </p>
    </div>
  );
}

function ArtOfMaking() {
  return (
    <div className="space-y-5 text-gray-500 text-[14px] leading-[1.8] lg:pr-12 lg:pt-12">
      <h2 className="font-garamond text-gray-500 text-[14px] font-medium uppercase tracking-[0.1em] mb-4 lg:mb-8">
        THE ART OF MAKING
      </h2>
      <p>We believe beautiful things do not need to be hurried.</p>
      <p>
        Working primarily with natural linen, we explore texture, colour, stitch and 
        silhouette with intention, allowing each piece to take shape at its own con
        sidered pace.
      </p>
      <p>
        Created primarily on a made-to-order basis, our approach values craftsman
        ship over speed, quality over quantity, and intention over excess.
      </p>
      <p>
        The result is clothing made not for a passing moment, but to be worn 
        often, cherished deeply, and made part of your own story.
      </p>
    </div>
  );
}

function StoryImages() {
  return (
    <div className="flex flex-col gap-6 md:gap-8">
      {/* Reading Image */}
      <div className="w-full aspect-[3/2] relative mt-2 overflow-hidden bg-gray-50">
        <Image 
          src="/images/story-reading.jpg" 
          alt="Person reading" 
          fill 
          className="object-cover" 
          sizes="(max-width: 1024px) 100vw, 50vw"
        />
      </div>

      {/* Embroidered Shirt Image */}
      <div className="w-full aspect-[3/2] relative overflow-hidden bg-gray-50">
        <Image 
          src="/images/story-embroidered.jpg" 
          alt="Embroidered shirt details" 
          fill 
          className="object-cover" 
          sizes="(max-width: 1024px) 100vw, 50vw"
        />
      </div>
    </div>
  );
}

export default function OurStoryPage() {
  return (
    <>
      <Navbar variant="dark" />
      <div className="min-h-screen bg-white pt-24 pb-0">
        
        <div className="max-w-[1200px] mx-auto px-6 lg:px-12">
          
          <div className="pt-4 mb-4">
            <BackButton fallbackHref="/" />
          </div>

          {/* MOBILE VIEW (lg:hidden) */}
          <div className="flex lg:hidden flex-col gap-12 pt-4">
            {/* 1. OUR STORY title at the top */}
            <h1 className="font-garamond text-gray-500 text-[14px] font-medium uppercase tracking-[0.1em] text-left">
              OUR STORY
            </h1>

            {/* 2. House Logo Illustration */}
            <LogoIllustration isMobile />

            {/* 3. FROM OUR SKETCHBOOK TO YOUR SOUL */}
            <FromOurSketchbook />

            {/* 4. BEYOND THE SKETCHBOOK */}
            <BeyondTheSketchbook />

            {/* 5. THE ART OF MAKING */}
            <ArtOfMaking />

            {/* 6. Story Images */}
            <div className="max-md:-mx-6">
              <StoryImages />
            </div>
          </div>

          {/* DESKTOP VIEW (hidden lg:grid) - 100% Unchanged */}
          <div className="hidden lg:grid grid-cols-2 gap-x-20 gap-y-16">
            
            {/* LEFT COLUMN */}
            <div className="flex flex-col gap-24">
              {/* Logo Illustration */}
              <LogoIllustration />

              {/* BEYOND THE SKETCHBOOK Text */}
              <BeyondTheSketchbook />

              {/* THE ART OF MAKING Text */}
              <ArtOfMaking />
            </div>

            {/* RIGHT COLUMN */}
            <div className="flex flex-col gap-16">
              {/* OUR STORY Text & Intro */}
              <div className="pt-4">
                <h1 className="font-garamond text-gray-500 text-[14px] font-medium uppercase tracking-[0.1em] mb-8">
                  OUR STORY
                </h1>
                <FromOurSketchbook />
              </div>

              {/* Images */}
              <StoryImages />
            </div>

          </div>

        </div>

        {/* AN OPEN CANVAS Section */}
        <div className="max-w-4xl mx-auto text-center space-y-5 text-gray-500 text-[14px] leading-[1.8] py-24 lg:py-32 px-6">
          <h2 className="font-garamond text-gray-500 text-[14px] font-medium uppercase tracking-[0.1em] mb-6">
            AN OPEN CANVAS
          </h2>
          <p>
            Pause Palette may begin with clothing, but its creative world is not limited by it.
          </p>
          <p>
            As the brand evolves, our illustrations may find expression through new colours, forms and objects — each becoming another way to carry the spirit of Pause Palette forward. The canvas may change. <span className="italic font-medium text-gray-700">The stories will continue.</span>
          </p>
        </div>

        {/* Full Width Footer Image */}
        <div className="w-full h-[50vh] lg:h-[70vh] min-h-[400px] lg:min-h-[max(500px,42vw)] relative overflow-hidden bg-gray-50">
          <Image 
            src="/images/story-clothesline.jpg" 
            alt="Shirts on a clothesline outdoors" 
            unoptimized
            fill 
            className="object-cover object-center" 
            sizes="100vw"
            priority
          />
        </div>

      </div>
      <Footer />
    </>
  );
}
