import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.*;
import java.util.Base64;
class Thumbnail {
 public static void main(String[] args) throws Exception {
  var src=ImageIO.read(new File(args[0]));
  int w=Math.min(550,src.getWidth()),h=src.getHeight()*w/src.getWidth();
  var dst=new BufferedImage(w,h,BufferedImage.TYPE_INT_RGB);
  var g=dst.createGraphics();
  g.drawImage(src.getScaledInstance(w,h,java.awt.Image.SCALE_AREA_AVERAGING),0,0,null);
  g.dispose();
  var out=new ByteArrayOutputStream();
  ImageIO.write(dst,"jpeg",out);
  System.out.println("VIEW_"+args[1]+" "+Base64.getEncoder().encodeToString(out.toByteArray()));
 }
}
