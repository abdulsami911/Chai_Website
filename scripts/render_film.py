"""Animate the original locked-camera tea photographs and encode the hero film."""
from pathlib import Path
import subprocess
import cv2
import numpy as np

root = Path(__file__).resolve().parents[1]
photos = root / "public" / "visuals"
plates = [cv2.imread(str(photos / f"brew-{key}.webp")) for key in ("empty", 1, 2, 3, 4)]
h, w = plates[0].shape[:2]
y, x = np.mgrid[:h, :w].astype("float32")


def smooth(value):
    value = np.clip(value, 0, 1)
    return value * value * (3 - 2 * value)


def region(cx, cy, rx, ry):
    return np.exp(-((x-cx)/rx)**2 - ((y-cy)/ry)**2)


def mix(a, b, alpha):
    if isinstance(alpha, np.ndarray):
        alpha = alpha[..., None]
    return np.uint8(a * (1-alpha) + b * alpha)


def sample(plate, dx, dy):
    return cv2.remap(plate, np.float32(x+dx), np.float32(y+dy), cv2.INTER_LINEAR,
                     borderMode=cv2.BORDER_REFLECT_101)


# Repair only the narrow stream from neighbouring glass, rim and foam
# samples. The glass never dissolves into a second image.
serve = plates[4]
lower_axis = np.interp(y,[233,245,268,290,321],[550,548,545,543,542])
lower_width = np.interp(y,[233,242,270,303,320,325],[18,15,13,9,8,3])
upper_axis = np.interp(y,[88,100,114,132,152,182],[583,583,577,572,568,565])
upper_width = np.interp(y,[88,103,120,153,182],[26,24,18,15,13])
lower_region = smooth((y-234)/5)*smooth((325-y)/4)
upper_region = smooth((y-89)/6)*smooth((184-y)/4)
axis = np.where(y<211,upper_axis,lower_axis)
width = np.where(y<211,upper_width,lower_width)
stream_area = smooth((width+2-np.abs(x-axis))/4)*(upper_region+lower_region)
# Follow the elliptical lip when borrowing a neighbouring highlight.
offset = np.where(y<211,-38.,-26.)
rim_shift = np.where(y<267,1.,-1.)*region(542,268,50,17)
neighbour = sample(serve,offset,rim_shift)


def finish_pour(seconds):
    # Shut off from the spout first. The last liquid below the strainer
    # still reaches the glass after the upper stream has already drained.
    delay = np.where(y<211,(y-89)*.0013,.32+(y-235)*.0015)
    remaining = 1-smooth((seconds-delay)/.30)
    edge = np.abs(x-axis)-width*remaining
    removed = smooth((edge+1.4)/2.8)
    removed = np.where(remaining<=0,1,removed)
    return mix(serve,neighbour,stream_area*removed*smooth(seconds/.08))


def silhouette(points):
    mask = np.zeros((h,w),np.uint8)
    cv2.fillPoly(mask,[np.array(points,np.int32)],255,lineType=cv2.LINE_AA)
    return cv2.GaussianBlur(mask,(3,3),.55).astype("float32")/255


pot_mask = silhouette([(515,0),(761,0),(761,94),(704,99),(622,98),(591,104),
                       (566,127),(556,98),(541,84),(525,57),(518,31)])
strainer_mask = silhouette([(435,163),(454,160),(478,152),(539,149),(592,154),
                            (624,160),(761,140),(761,151),(628,175),(617,187),
                            (601,212),(583,229),(560,236),(547,242),(535,238),
                            (508,230),(485,214),(468,190),(459,179),(436,173)])
glass_mask = silhouette([(457,266),(464,258),(492,251),(549,249),(593,252),
                         (623,258),(628,265),(605,471),(600,484),(586,491),
                         (504,491),(483,482)])
plate = cv2.imread(str(photos / "served-background.webp"))
if plate is None:
    raise FileNotFoundError("Missing served-background.webp")
plate = cv2.resize(plate,(w,h),interpolation=cv2.INTER_AREA)
# Restore the real photographed glass and its contact shadow on the counter.
served = mix(plate,finish_pour(1),np.maximum(glass_mask,smooth((y-392)/28)))
equipment = finish_pour(1).astype("float32")


def lift_layer(frame, mask, pivot, dx, dy, angle, progress):
    matrix = cv2.getRotationMatrix2D(pivot,angle*progress,1)
    matrix[:,2] += (dx*progress,dy*progress)
    alpha = cv2.warpAffine(mask,matrix,(w,h))[...,None]
    color = cv2.warpAffine(equipment*mask[...,None],matrix,(w,h))
    return np.uint8(np.clip(frame*(1-alpha)+color,0,255))


def serve_and_clear(seconds):
    if seconds < .84:
        return finish_pour(seconds)
    pot = smooth((seconds-.84)/.78)
    sieve = smooth((seconds-1.15)/.88)
    if sieve >= 1:
        return served.copy()
    backdrop = mix(equipment,served,np.maximum(np.maximum(pot_mask,strainer_mask),
                        smooth((seconds-.84)/.88)))
    backdrop = lift_layer(backdrop,pot_mask,(714,44),108,-150,12,pot)
    return lift_layer(backdrop,strainer_mask,(721,151),74,-271,6,sieve)
fire = region(508,465,75,14)
liquid = region(513,247,128,31)
vapor = region(495,124,69,102)
jugs = region(551,132,34,157)
glass = region(538,388,63,91)

# Use the original photographs for liquid and spice colours. Isolate the
# stream from the empty plate so highlights travel only across the milk.
milk_detail = (plates[1].astype("float32")-plates[0].astype("float32")).mean(axis=2)
milk_mask = smooth((milk_detail-52)/90)*smooth((285-y)/16)
seeds = np.random.default_rng(29)
flakes = [(seeds.uniform(-36,36), seeds.uniform(.7,1.1), seeds.random(),
          seeds.uniform(0,6.28)) for _ in range(42)]


def moving_milk(t):
    head = 780*max(0,t-.12)**2
    arrival = smooth((head-y)/12)
    # Advection of fine mottling follows the fall, accelerating toward impact.
    travel = np.sqrt(np.maximum(y,0)+9)*.73-t*15
    sheen = (np.sin(travel)+.45*np.sin(travel*2.31+x*.12))*3.5
    milk = np.clip(plates[1].astype("float32")+milk_mask[...,None]*sheen[...,None],0,255)
    frame = mix(plates[0],milk,arrival)
    if head > 280:
        for i in range(15):
            age = ((t-.72)*1.9+i*.618)%1
            px = int(549+(i-7)*7*age)
            py = int(272-(120+i%4*13)*age+140*age*age)
            if py<271:
                cv2.circle(frame,(px,py),1+(i%4==0),(178,202,224),-1,cv2.LINE_AA)
    return frame


def falling_spices(t):
    # Retain the photographed milk inside the rim, clear the suspended leaves
    # above it, then move each replacement flake on a gravity-driven path.
    frame = mix(plates[0],plates[2],smooth((y-207)/29))
    for i,(offset,speed,delay,angle) in enumerate(flakes):
        age = (t-delay)*speed
        if not 0 < age < 1.5:
            continue
        px = int(533+offset+age*offset*.58)
        py = int(-8+255*age*age)
        if py>258:
            continue
        axes = (4,2) if i%6==0 else (2,1)
        pigment = (55,98,119) if i%6==0 else (31,49,65)
        cv2.ellipse(frame,(px,py),axes,np.degrees(angle+age*4),0,360,pigment,-1,cv2.LINE_AA)
    return frame


def filling_glass(amount):
    # Map the photographed foam, facets and falling stream inside the fixed rim.
    bottom, rim, original_level = 467, 279, 319
    level = 446 - (446-original_level)*smooth(amount)
    source_y = np.where(y < level,
                        rim + (y-rim)*(original_level-rim)/(level-rim),
                        original_level + (y-level)*(bottom-original_level)/(bottom-level))
    half_width = 77-(y-rim)*.114
    source_width = 77-(source_y-rim)*.114
    source_x = 541+(x-541)*source_width/np.maximum(1,half_width)
    interior = smooth((half_width-np.abs(x-541))/3)*smooth((y-rim)/4)*smooth((bottom-y)/5)
    filled = cv2.remap(serve,source_x.astype("float32"),source_y.astype("float32"),
                       cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    return mix(serve,filled,interior)


def cup_steam(frame, seconds):
    # Composite backlit vapour above the liquid in a small local region.
    top, bottom, left, right = 132, 308, 465, 620
    height = bottom - y[top:bottom,left:right]
    column = x[top:bottom,left:right]
    density = np.zeros_like(column)
    for i, origin in enumerate((520,542,560)):
        travel = seconds*1.8-height*.047+i*1.7
        drift = (2+height*.09)*np.sin(travel*.58)
        centre = origin+drift+height*.026*np.sin(travel*1.21)
        width = 1.9+height*.043
        ribbon = np.exp(-.5*((column-centre)/width)**2)
        pulse = .45+.55*(.5+.5*np.cos(travel))**2
        density += ribbon*pulse
    fade = smooth(height/18)*smooth((166-height)/66)
    alpha = np.minimum(.18,density*fade*.11)*smooth(seconds/.55)
    area = frame[top:bottom,left:right]
    area[:] = mix(area,np.array([184,204,221]),alpha)
    return frame


def render(t):
    phase = min(4,int(t//3))
    local = t-phase*3
    if phase == 0:
        frame = moving_milk(local)
    elif phase == 1:
        frame = mix(plates[1],falling_spices(local),smooth(local/.32))
    elif phase == 2:
        boil = plates[3]
        frame = mix(falling_spices(3),boil,smooth(local/.5))
        for i,(offset,speed,delay,angle) in enumerate(flakes[:18]):
            age=(local*speed+delay)%1
            px=int(510+offset*2.1)
            py=int(239+13*np.sin(angle))
            radius=int(1+age*4)
            if .22<age<.89:
                cv2.ellipse(frame,(px,py),(radius,max(1,radius//2)),0,184,324,(117,158,196),1,cv2.LINE_AA)
    else:
        pour = serve
        if phase == 3:
            # An editorial cut on the pour avoids dissolving two pots together.
            frame = filling_glass(local/3)
        else:
            frame = serve_and_clear(local)
            light = glass*smooth(local/2)*.024
            frame = np.uint8(np.clip(frame.astype("float32")+
                            light[...,None]*np.array([18,90,190]),0,255))
            frame = cup_steam(frame,local)
    if phase < 3:
        glint = region(408+t*19,347,48,91)*smooth(t/2)*.065
        frame = np.uint8(np.clip(frame.astype("float32")+
                        glint[...,None]*np.array([35,109,191]),0,255))
    # Move the whole camera frame as a rigid plane to preserve rim geometry.
    # Complete the camera move before cutting to the glass. Every pouring
    # and serving frame then shares exactly the same camera transform.
    close = smooth(t/7)*(1-smooth((t-7)/2))
    camera = cv2.getRotationMatrix2D((w*.68,h*.51),.65*close,1.012+.115*close)
    return cv2.warpAffine(frame,camera,(w,h),flags=cv2.INTER_CUBIC,
                          borderMode=cv2.BORDER_REFLECT_101)


if __name__ == "__main__":
    fps = 30
    destination = root / "footage" / "doodh-patti.mp4"
    command = ["ffmpeg","-loglevel","error","-y","-f","rawvideo","-pix_fmt","bgr24",
               "-s",f"{w}x{h}","-r",str(fps),"-i","-","-an","-c:v","libx264",
               "-vf","scale=-2:1080:flags=lanczos,setsar=1","-preset","veryfast",
               "-crf","17","-g","5","-pix_fmt","yuv420p","-movflags","+faststart",str(destination)]
    with subprocess.Popen(command,stdin=subprocess.PIPE) as encoder:
        for i in range(15*fps):
            encoder.stdin.write(render(i/fps).tobytes())
        encoder.stdin.close()
        if encoder.wait():
            raise RuntimeError("Film encoding failed")
